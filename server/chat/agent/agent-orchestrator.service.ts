import { Injectable, Logger, Inject } from '@nestjs/common';
import { OllamaClientService } from './ollama-client.service';
import { ToolRegistryService, ToolExecutionOutput } from '../tools/tool.registry';
import { SourceAttributionService } from '../sources/source-attribution.service';
import { ChatMessage, EvidenceRecord } from './agent.types';
import { AGENT_SYSTEM_PROMPT } from './agent.prompt';

export interface AgentRunOptions {
  stream?: boolean;
  onDelta?: (delta: string) => void;
}

export interface AgentRunResult {
  reply: string;
  actionUrl?: string;
  actionText?: string;
  sources?: string[];
  timing: {
    totalDurationMs: number;
    llmDurationMs: number;
    toolDurationMs: number;
    iterations: number;
  };
}

const PROJECT_TOOL_NAMES = new Set([
  'list_published_projects',
  'find_projects_by_technology',
  'search_projects',
  'get_project_details',
]);

function isProjectIntent(query: string): boolean {
  const lower = query.toLowerCase();
  return /\b(project|projects|projet|projets|portfolio|yajoura|oliverar|arsii|jci|pestgm|fake news|tech news|cancer|registration agent|built|developed|application|app)\b/.test(
    lower,
  );
}

function cleanPlainText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/\\([*#_`[\]()|])/g, '$1')
    .trim();
}

@Injectable()
export class AgentOrchestratorService {
  private readonly logger = new Logger(AgentOrchestratorService.name);
  private readonly MAX_ITERATIONS = 4;

  constructor(
    @Inject(OllamaClientService) private readonly ollamaClient: OllamaClientService,
    @Inject(ToolRegistryService) private readonly toolRegistry: ToolRegistryService,
    @Inject(SourceAttributionService) private readonly sourceAttribution: SourceAttributionService,
  ) {}

  async run(
    userMessage: string,
    history?: Array<{ sender: string; text: string }>,
    options?: AgentRunOptions,
  ): Promise<AgentRunResult> {
    const requestStart = Date.now();
    let totalLlmMs = 0;
    let totalToolMs = 0;
    let completedIterations = 0;

    const trimmed = userMessage.trim();

    // Build initial conversation messages
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: AGENT_SYSTEM_PROMPT,
      },
    ];

    if (Array.isArray(history)) {
      for (const h of history.slice(-6)) {
        if (h.sender && h.text) {
          messages.push({
            role: h.sender === 'user' ? 'user' : 'assistant',
            content: h.text,
          });
        }
      }
    }

    messages.push({
      role: 'user',
      content: trimmed,
    });

    const tools = this.toolRegistry.getToolDefinitions();
    const evidenceLedger: EvidenceRecord[] = [];
    const toolCache = new Map<string, ToolExecutionOutput>();
    let finalAnswer = '';
    let projectToolCalled = false;
    let projectToolErrored = false;
    const requiresProjectTool = isProjectIntent(trimmed);

    this.logger.log(`Starting dynamic tool-calling agent loop for query: "${trimmed}"`);

    for (let iteration = 1; iteration <= this.MAX_ITERATIONS; iteration++) {
      completedIterations = iteration;
      this.logger.log(`[Agent Loop] Iteration ${iteration} of ${this.MAX_ITERATIONS}`);

      const chatResponse = await this.ollamaClient.sendChat(messages, tools);
      totalLlmMs += chatResponse.durationMs;
      const assistantMessage = chatResponse.message;

      // Case A: Model requested tool calls
      if (
        assistantMessage.tool_calls &&
        Array.isArray(assistantMessage.tool_calls) &&
        assistantMessage.tool_calls.length > 0
      ) {
        this.logger.log(
          `[Agent Loop] Model requested ${assistantMessage.tool_calls.length} concurrent tool call(s) in iteration ${iteration}`,
        );

        // Append assistant's tool-calling message to history
        messages.push({
          role: 'assistant',
          content: assistantMessage.content || '',
          tool_calls: assistantMessage.tool_calls as any,
        });

        // Execute all independent tool calls concurrently with controlled Promise.all
        const toolExecStart = Date.now();
        const executionResults = await Promise.all(
          assistantMessage.tool_calls.map(async (tc) => {
            const toolCallId = tc.id || `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            const toolName = tc.function.name;
            const toolArgs = tc.function.arguments;
            const cacheKey = `${toolName}:${typeof toolArgs === 'string' ? toolArgs : JSON.stringify(toolArgs)}`;

            let executionOutput: ToolExecutionOutput;
            if (toolCache.has(cacheKey)) {
              this.logger.debug(`[Tool Cache Hit] Reusing cached result for "${cacheKey}"`);
              executionOutput = toolCache.get(cacheKey)!;
            } else {
              executionOutput = await this.toolRegistry.executeTool(toolName, toolArgs);
              toolCache.set(cacheKey, executionOutput);
            }

            return { toolCallId, toolName, executionOutput };
          }),
        );
        totalToolMs += Date.now() - toolExecStart;

        // Process results and append tool result messages
        for (const res of executionResults) {
          if (PROJECT_TOOL_NAMES.has(res.toolName)) {
            projectToolCalled = true;
            try {
              const parsed = JSON.parse(res.executionOutput.resultPayload);
              if (parsed?.error) {
                projectToolErrored = true;
              }
            } catch {
              // ignore parse error
            }
          }
          for (const ev of res.executionOutput.evidence) {
            evidenceLedger.push(ev);
          }
          messages.push({
            role: 'tool',
            tool_call_id: res.toolCallId,
            name: res.toolName,
            content: res.executionOutput.resultPayload,
          });
        }

        // Check if client requested streaming for the final answer on subsequent iteration
        if (options?.stream && options.onDelta && iteration < this.MAX_ITERATIONS) {
          try {
            const streamResult = await this.ollamaClient.streamChat(messages, options.onDelta);
            totalLlmMs += streamResult.durationMs;
            finalAnswer = streamResult.content.trim();
            completedIterations++;
            this.logger.log(`[Agent Loop] Streamed final answer in ${streamResult.durationMs}ms`);
            break;
          } catch (streamErr: any) {
            this.logger.warn(`Streaming attempt failed, falling back to non-streamed: ${streamErr.message}`);
          }
        }

        // Loop continues if streaming not requested or failed
        continue;
      }

      // Case B: Model generated final textual response directly
      if (assistantMessage.content) {
        if (requiresProjectTool && !projectToolCalled && iteration < this.MAX_ITERATIONS) {
          this.logger.warn(
            `[Agent Loop] Project query "${trimmed}" attempted direct answer without tool retrieval on iteration ${iteration}. Enforcing tool call.`,
          );
          messages.push({
            role: 'assistant',
            content: assistantMessage.content,
          });
          messages.push({
            role: 'user',
            content:
              'You MUST call a project retrieval tool (list_published_projects, find_projects_by_technology, search_projects, or get_project_details) to retrieve verified PostgreSQL records before answering.',
          });
          continue;
        }

        finalAnswer = assistantMessage.content.trim();
        if (options?.onDelta) {
          options.onDelta(finalAnswer);
        }
        this.logger.log(`[Agent Loop] Final answer generated on iteration ${iteration}`);
        break;
      }
    }

    if (requiresProjectTool && !projectToolCalled) {
      finalAnswer =
        "I could not retrieve Rayen's published project records right now. Please try again shortly or browse the Projects section directly.";
      if (options?.onDelta) {
        options.onDelta(finalAnswer);
      }
    } else if (projectToolErrored && evidenceLedger.length === 0) {
      finalAnswer =
        "I encountered a database retrieval error while looking up Rayen's published projects. Please try again shortly.";
      if (options?.onDelta) {
        options.onDelta(finalAnswer);
      }
    } else if (!finalAnswer) {
      finalAnswer =
        "Rayen's published portfolio does not contain information to answer this specific query. Please feel free to ask about his published projects, tech stack, or alternance availability.";
      if (options?.onDelta) {
        options.onDelta(finalAnswer);
      }
    }

    const plainAnswer = cleanPlainText(finalAnswer);

    // Build verified source attribution strictly from accumulated evidence
    const attribution = this.sourceAttribution.buildAttribution(evidenceLedger, trimmed, plainAnswer);
    const totalDurationMs = Date.now() - requestStart;

    this.logger.log(
      `[Agent Complete] Finished in ${totalDurationMs}ms (LLM: ${totalLlmMs}ms, Tools: ${totalToolMs}ms, Iterations: ${completedIterations})`,
    );

    return {
      reply: plainAnswer,
      actionUrl: attribution.actionUrl,
      actionText: attribution.actionText,
      sources: attribution.sources,
      timing: {
        totalDurationMs,
        llmDurationMs: totalLlmMs,
        toolDurationMs: totalToolMs,
        iterations: completedIterations,
      },
    };
  }
}
