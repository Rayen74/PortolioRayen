import { IsNotEmpty, IsString, IsOptional, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChatMessageDto {
  @ApiProperty({ description: 'Visitor message' })
  @IsString()
  @IsNotEmpty()
  message!: string;

  @ApiProperty({ description: 'Conversation history', required: false })
  @IsOptional()
  @IsArray()
  history?: Array<{ sender: string; text: string }>;

  @ApiProperty({ description: 'Enable SSE response streaming', required: false })
  @IsOptional()
  stream?: boolean;
}

