import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendContactDto {
  @ApiProperty({ example: 'John Doe', description: 'Sender full name' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'john@example.com', description: 'Sender email address' })
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(150)
  email!: string;

  @ApiPropertyOptional({ example: 'Full-Stack Web App', description: 'Selected project domain/scope' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  scope?: string;

  @ApiProperty({ example: 'Hello Rayen, I would like to discuss a project...', description: 'Message body' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message!: string;

  // Honeypot field for bot detection (must remain empty for real humans)
  @ApiPropertyOptional({ description: 'Honeypot field (must be empty)' })
  @IsString()
  @IsOptional()
  website?: string;
}

