import { Injectable, Logger, Inject } from '@nestjs/common';
import { AgentOrchestratorService, AgentRunOptions } from './agent/agent-orchestrator.service';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @Inject(AgentOrchestratorService)
    private readonly agentOrchestrator: AgentOrchestratorService,
  ) {}

  async processMessage(
    message: string,
    history?: Array<{ sender: string; text: string }>,
    options?: AgentRunOptions,
  ) {
    return this.agentOrchestrator.run(message, history, options);
  }
}
