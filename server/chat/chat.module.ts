import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { AgentOrchestratorService } from './agent/agent-orchestrator.service';
import { OllamaClientService } from './agent/ollama-client.service';
import { ToolRegistryService } from './tools/tool.registry';
import { ProjectToolsService } from './tools/project-tools.service';
import { KnowledgeToolsService } from './tools/knowledge-tools.service';
import { SourceAttributionService } from './sources/source-attribution.service';

@Module({
  controllers: [ChatController],
  providers: [
    ChatService,
    AgentOrchestratorService,
    OllamaClientService,
    ToolRegistryService,
    ProjectToolsService,
    KnowledgeToolsService,
    SourceAttributionService,
  ],
  exports: [ChatService],
})
export class ChatModule {}
