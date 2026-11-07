import { Controller, Post, Body, Req, Ip, HttpCode, HttpStatus, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { EmailService } from './email.service';
import { SendContactDto } from './dto/send-contact.dto';

@ApiTags('Contact')
@Controller('api/contact')
export class EmailController {
  constructor(@Inject(EmailService) private readonly emailService: EmailService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit contact message from public portfolio' })
  @ApiResponse({ status: 200, description: 'Message sent successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed or missing fields' })
  async sendContact(
    @Body() dto: SendContactDto,
    @Ip() ipAddress: string,
    @Req() req: Request,
  ) {
    const clientIp = (req.headers['x-forwarded-for'] as string) || ipAddress;
    return this.emailService.handleContactSubmission(dto, clientIp);
  }
}

