import { Controller, Post, Body, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { ChatMessageDto } from './chat.dto';

@ApiTags('Chat')
@Controller('api/chat')
export class ChatController {
  constructor(@Inject(ChatService) private readonly chatService: ChatService) {}

  @Post()
  @ApiOperation({ summary: 'Send message to AETHER-01 AI companion' })
  @ApiResponse({ status: 200, description: 'AI Companion response' })
  async chat(@Body() dto: ChatMessageDto) {
    return this.chatService.processMessage(dto.message, dto.history);
  }
}

