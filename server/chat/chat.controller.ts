import { Controller, Post, Body, Inject, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import { ChatService } from './chat.service';
import { ChatMessageDto } from './chat.dto';

@ApiTags('Chat')
@Controller('api/chat')
export class ChatController {
  constructor(@Inject(ChatService) private readonly chatService: ChatService) {}

  @Post()
  @ApiOperation({ summary: 'Send message to AETHER-01 AI companion' })
  @ApiResponse({ status: 200, description: 'AI Companion response' })
  async chat(@Body() dto: ChatMessageDto, @Res() res: Response) {
    if (dto.stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      try {
        const result = await this.chatService.processMessage(dto.message, dto.history, {
          stream: true,
          onDelta: (delta: string) => {
            res.write(`data: ${JSON.stringify({ type: 'delta', delta })}\n\n`);
          },
        });

        res.write(
          `data: ${JSON.stringify({
            type: 'meta',
            actionUrl: result.actionUrl,
            actionText: result.actionText,
            sources: result.sources,
            timing: result.timing,
          })}\n\n`,
        );
        res.write('data: [DONE]\n\n');
        res.end();
      } catch (err: any) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: err.message })}\n\n`);
        res.end();
      }
      return;
    }

    const result = await this.chatService.processMessage(dto.message, dto.history);
    return res.status(200).json(result);
  }
}
