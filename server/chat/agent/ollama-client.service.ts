import {
  Injectable,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ChatMessage, ToolDefinition } from './agent.types';

export class OllamaBillingRequiredException extends HttpException {
  constructor(message: string) {
    super(
      {
        statusCode: HttpStatus.PAYMENT_REQUIRED,
        error: 'UPSTREAM_PAYMENT_REQUIRED',
        message,
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}

export class OllamaUpstreamException extends HttpException {
  constructor(status: number, message: string) {
    super(
      {
        statusCode: status,
        error: 'UPSTREAM_AI_ERROR',
        message,
      },
      status >= 400 && status < 600 ? status : HttpStatus.BAD_GATEWAY,
    );
  }
}

interface ProviderConfig {
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  isOpenRouter?: boolean;
}

@Injectable()
export class OllamaClientService {
  private readonly logger = new Logger(OllamaClientService.name);
  private static readonly rateLimitCooldowns = new Map<string, number>();

  private getTimeoutMs(): number {
    return Number(process.env.OLLAMA_TIMEOUT_MS) || 60000;
  }

  private isProviderCoolingDown(name: string): boolean {
    const cooldownUntil = OllamaClientService.rateLimitCooldowns.get(name);
    if (!cooldownUntil) return false;
    if (Date.now() > cooldownUntil) {
      OllamaClientService.rateLimitCooldowns.delete(name);
      return false;
    }
    return true;
  }

  private markProviderRateLimited(name: string, cooldownMinutes = 5): void {
    const until = Date.now() + cooldownMinutes * 60 * 1000;
    OllamaClientService.rateLimitCooldowns.set(name, until);
    this.logger.warn(`Provider "${name}" rate-limited. Skipping for ${cooldownMinutes} minutes.`);
  }

  private getAvailableProviders(): ProviderConfig[] {
    const list: ProviderConfig[] = [];

    // Priority 1: Groq (Ultra-fast primary provider, ~300ms)
    if (process.env.GROQ_API_KEY) {
      list.push({
        name: 'Groq',
        baseUrl: process.env.GROQ_BASE_URL || process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1',
        apiKey: process.env.GROQ_API_KEY,
        model: process.env.GROQ_MODEL || process.env.LLM_MODEL || 'qwen/qwen3.8-27b',
      });
    }

    // Priority 2: OpenRouter Primary (Fallback)
    if (process.env.OPENROUTER_API_KEY) {
      list.push({
        name: 'OpenRouter (Primary)',
        baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
        apiKey: process.env.OPENROUTER_API_KEY,
        model: process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free',
        isOpenRouter: true,
      });

      // Priority 3: OpenRouter Fallback
      if (process.env.OPENROUTER_FALLBACK_MODEL) {
        list.push({
          name: 'OpenRouter (Fallback)',
          baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
          apiKey: process.env.OPENROUTER_API_KEY,
          model: process.env.OPENROUTER_FALLBACK_MODEL,
          isOpenRouter: true,
        });
      }
    }

    // Priority 4: Ollama Cloud / Local Ollama (Last resort)
    if (process.env.OLLAMA_API_KEY || process.env.OLLAMA_BASE_URL) {
      list.push({
        name: 'Ollama',
        baseUrl: process.env.OLLAMA_BASE_URL || 'https://ollama.com',
        apiKey: process.env.OLLAMA_API_KEY || '',
        model: process.env.OLLAMA_MODEL || 'gpt-oss:120b',
      });
    }

    // Filter out providers currently on cooldown from 429 quota exhaustion
    const active = list.filter((p) => !this.isProviderCoolingDown(p.name));
    return active.length > 0 ? active : list;
  }

  async sendChat(
    messages: ChatMessage[],
    tools?: ToolDefinition[],
  ): Promise<{
    message: {
      role: 'assistant';
      content?: string;
      tool_calls?: Array<{
        id?: string;
        function: {
          name: string;
          arguments: Record<string, any> | string;
        };
      }>;
    };
    rawResponse?: any;
    durationMs: number;
  }> {
    const providers = this.getAvailableProviders();
    if (providers.length === 0) {
      throw new OllamaUpstreamException(
        HttpStatus.UNAUTHORIZED,
        'No AI provider API key configured (OPENROUTER_API_KEY or GROQ_API_KEY).',
      );
    }

    let lastError: any = null;
    for (const provider of providers) {
      try {
        return await this.executeChatWithProvider(provider, messages, tools);
      } catch (err: any) {
        lastError = err;
        this.logger.warn(
          `[Provider Fallback] Provider "${provider.name}" (${provider.model}) failed: ${err.message}. Trying next available provider...`,
        );
      }
    }

    throw (
      lastError ||
      new OllamaUpstreamException(
        HttpStatus.BAD_GATEWAY,
        'All configured AI providers failed to fulfill the request.',
      )
    );
  }

  private async executeChatWithProvider(
    provider: ProviderConfig,
    messages: ChatMessage[],
    tools?: ToolDefinition[],
  ): Promise<{
    message: {
      role: 'assistant';
      content?: string;
      tool_calls?: Array<{
        id?: string;
        function: {
          name: string;
          arguments: Record<string, any> | string;
        };
      }>;
    };
    rawResponse?: any;
    durationMs: number;
  }> {
    const isOllamaEndpoint = provider.name === 'Ollama' && !provider.isOpenRouter;
    const endpoint = isOllamaEndpoint
      ? `${provider.baseUrl.replace(/\/+$/, '')}/api/chat`
      : `${provider.baseUrl.replace(/\/+$/, '')}/chat/completions`;

    this.logger.log(`Dispatching request to ${provider.name} at ${endpoint} (Model: ${provider.model})`);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${provider.apiKey}`,
      'Content-Type': 'application/json',
    };

    if (provider.isOpenRouter) {
      headers['HTTP-Referer'] = process.env.APP_URL || 'http://localhost:3000';
      headers['X-Title'] = 'PortolioRayen AETHER-01';
    }

    const payload: any = {
      model: provider.model,
      messages: messages.map((m) => {
        const item: any = { role: m.role, content: m.content || '' };
        if (m.tool_calls) item.tool_calls = m.tool_calls;
        if (m.tool_call_id) item.tool_call_id = m.tool_call_id;
        if (m.name) item.name = m.name;
        return item;
      }),
      temperature: 0.1,
    };

    if (isOllamaEndpoint) {
      payload.stream = false;
    }

    if (tools && tools.length > 0) {
      payload.tools = tools;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.getTimeoutMs());
    const requestStart = Date.now();

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      clearTimeout(timeoutId);
      throw new OllamaUpstreamException(
        HttpStatus.BAD_GATEWAY,
        `Connection to ${provider.name} failed: ${fetchErr.message}`,
      );
    }

    clearTimeout(timeoutId);

    // Single retry on 429 for rate-limited providers
    if (response.status === 429) {
      this.logger.warn(`${provider.name} returned HTTP 429. Waiting 1500ms before retrying once...`);
      await new Promise((r) => setTimeout(r, 1500));
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
      } catch (retryErr: any) {
        this.logger.warn(`Retry failed on 429: ${retryErr.message}`);
      }
    }

    if (!response.ok) {
      if (response.status === 429) {
        this.markProviderRateLimited(provider.name, 10);
      }

      let errorBody = '';
      try {
        const errJson = await response.json();
        errorBody = errJson.error?.message || errJson.error || JSON.stringify(errJson);
      } catch {
        errorBody = await response.text();
      }

      throw new OllamaUpstreamException(
        response.status,
        `${provider.name} returned HTTP ${response.status}: ${errorBody}`,
      );
    }

    const data: any = await response.json();
    const durationMs = Date.now() - requestStart;

    const assistantMessage = isOllamaEndpoint ? data.message : data.choices?.[0]?.message;

    const hasContent = Boolean(assistantMessage?.content && assistantMessage.content.trim().length > 0);
    const hasToolCalls = Boolean(assistantMessage?.tool_calls && assistantMessage.tool_calls.length > 0);

    if (!assistantMessage || (!hasContent && !hasToolCalls)) {
      throw new OllamaUpstreamException(
        HttpStatus.BAD_GATEWAY,
        `${provider.name} (${provider.model}) returned an empty response.`,
      );
    }

    this.logger.log(`[LLM Request] ${provider.name} (${provider.model}) finished in ${durationMs}ms`);

    return {
      message: assistantMessage,
      rawResponse: data,
      durationMs,
    };
  }

  async streamChat(
    messages: ChatMessage[],
    onChunk: (delta: string) => void,
  ): Promise<{ content: string; durationMs: number }> {
    const providers = this.getAvailableProviders();
    let lastError: any = null;

    for (const provider of providers) {
      try {
        return await this.executeStreamWithProvider(provider, messages, onChunk);
      } catch (err: any) {
        lastError = err;
        this.logger.warn(
          `[Stream Fallback] Provider "${provider.name}" failed (${err.message}). Trying next provider...`,
        );
      }
    }

    throw (
      lastError ||
      new OllamaUpstreamException(HttpStatus.BAD_GATEWAY, 'All streaming providers failed.')
    );
  }

  private async executeStreamWithProvider(
    provider: ProviderConfig,
    messages: ChatMessage[],
    onChunk: (delta: string) => void,
  ): Promise<{ content: string; durationMs: number }> {
    const isOllamaEndpoint = provider.name === 'Ollama' && !provider.isOpenRouter;
    const endpoint = isOllamaEndpoint
      ? `${provider.baseUrl.replace(/\/+$/, '')}/api/chat`
      : `${provider.baseUrl.replace(/\/+$/, '')}/chat/completions`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${provider.apiKey}`,
      'Content-Type': 'application/json',
    };

    if (provider.isOpenRouter) {
      headers['HTTP-Referer'] = process.env.APP_URL || 'http://localhost:3000';
      headers['X-Title'] = 'PortolioRayen AETHER-01';
    }

    const payload: any = {
      model: provider.model,
      messages: messages.map((m) => {
        const item: any = { role: m.role, content: m.content || '' };
        if (m.tool_calls) item.tool_calls = m.tool_calls;
        if (m.tool_call_id) item.tool_call_id = m.tool_call_id;
        if (m.name) item.name = m.name;
        return item;
      }),
      temperature: 0.1,
      stream: true,
    };

    const requestStart = Date.now();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok || !response.body) {
      if (response.status === 429) {
        this.markProviderRateLimited(provider.name, 10);
      }
      throw new OllamaUpstreamException(response.status, `Streaming failed on ${provider.name}.`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let fullContent = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed === 'data: [DONE]') continue;
        if (trimmed.startsWith('data: ')) {
          try {
            const parsed = JSON.parse(trimmed.slice(6));
            const delta = isOllamaEndpoint
              ? parsed.message?.content
              : parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullContent += delta;
              onChunk(delta);
            }
          } catch {
            // ignore partial chunk parse error
          }
        }
      }
    }

    const durationMs = Date.now() - requestStart;
    this.logger.log(
      `[LLM Stream] ${provider.name} (${provider.model}) completed streaming in ${durationMs}ms`,
    );

    return { content: fullContent, durationMs };
  }
}
