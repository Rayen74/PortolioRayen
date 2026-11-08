import { Injectable, Logger, BadRequestException, InternalServerErrorException, Inject } from '@nestjs/common';
import { Resend } from 'resend';
import { PrismaService } from '../prisma/prisma.service';
import { SendContactDto } from './dto/send-contact.dto';
import { generateNotificationEmailHtml, generateConfirmationEmailHtml, generateOtpEmailHtml } from './email.templates';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resend: Resend | null = null;

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey && apiKey.trim() !== '') {
      this.resend = new Resend(apiKey);
      this.logger.log('Resend email client initialized successfully.');
    } else {
      this.logger.warn('RESEND_API_KEY is not defined. Email dispatch will be simulated in console.');
    }
  }

  async handleContactSubmission(dto: SendContactDto, ipAddress?: string) {
    // 1. Honeypot anti-spam check (if website field has any content, it's a bot)
    if (dto.website && dto.website.trim().length > 0) {
      this.logger.warn(`Spam bot caught via honeypot field from IP ${ipAddress || 'unknown'}`);
      // Return success silently so bot doesn't know it was caught
      return { success: true, message: 'Message sent successfully.' };
    }

    const recipient = process.env.EMAIL_TO || 'rayenchaaben0704@gmail.com';
    const sender = process.env.EMAIL_FROM || 'onboarding@resend.dev';

    let resendId: string | null = null;

    // 2. Send email via Resend SDK if key is configured
    if (this.resend) {
      try {
        const result = await this.resend.emails.send({
          from: sender,
          to: recipient,
          replyTo: dto.email,
          subject: `🚀 [Portfolio Contact] New message from ${dto.name}${dto.scope ? ` (${dto.scope})` : ''}`,
          html: generateNotificationEmailHtml({
            name: dto.name,
            email: dto.email,
            scope: dto.scope,
            message: dto.message,
            ipAddress,
          }),
        });

        if (result.error) {
          this.logger.error(`Resend API error: ${result.error.message}`);
          throw new InternalServerErrorException(`Email provider error: ${result.error.message}`);
        }

        resendId = result.data?.id || null;
        this.logger.log(`Email dispatched to ${recipient} (Resend ID: ${resendId})`);

        // 3. Optional: send confirmation back to visitor if enabled
        if (process.env.EMAIL_CONTACT_CONFIRMATION === 'true' && sender !== 'onboarding@resend.dev') {
          // Note: Onboarding sender on Resend free tier can only send to account owner email
          await this.resend.emails.send({
            from: sender,
            to: dto.email,
            subject: 'Thank you for reaching out to Rayen Chaaben',
            html: generateConfirmationEmailHtml(dto.name),
          }).catch(err => {
            this.logger.warn(`Confirmation receipt could not be sent: ${err.message}`);
          });
        }
      } catch (err: any) {
        this.logger.error('Failed to send email via Resend', err.stack);
        throw new InternalServerErrorException(err.message || 'Failed to dispatch email');
      }
    } else {
      this.logger.log(`[SIMULATED EMAIL] To: ${recipient} | From: ${dto.name} <${dto.email}> | Message: ${dto.message}`);
    }

    // 4. Record submission in PostgreSQL database
    try {
      const record = await this.prisma.contactSubmission.create({
        data: {
          name: dto.name,
          email: dto.email,
          scope: dto.scope || null,
          message: dto.message,
          ipAddress: ipAddress || null,
          resendId: resendId,
        },
      });

      return {
        success: true,
        id: record.id,
        message: 'Your message has been received! I will get back to you within 24 hours.',
      };
    } catch (dbErr: any) {
      this.logger.error('Failed to persist contact submission in DB', dbErr.stack);
      // Even if DB insert fails, the email was sent, so return success to visitor
      return {
        success: true,
        message: 'Your message has been delivered.',
      };
    }
  }

  async sendAdminLoginOtp(recipient: string, otp: string, expiresAt: Date): Promise<void> {
    const sender = process.env.EMAIL_FROM || 'onboarding@resend.dev';
    const minutes = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 60000));

    if (this.resend) {
      try {
        const result = await this.resend.emails.send({
          from: sender,
          to: recipient,
          subject: 'Your CMS Login Verification Code',
          html: generateOtpEmailHtml(otp, minutes),
          text: `Your AETHER CMS verification code is: ${otp}. It expires in ${minutes} minutes. Never share this code.`,
        });

        if (result.error) {
          this.logger.error(`Resend OTP API error: ${result.error.message}`);
          throw new InternalServerErrorException(`Email provider error: ${result.error.message}`);
        }

        this.logger.log(`Security OTP dispatched to ${recipient} (Resend ID: ${result.data?.id})`);
      } catch (err: any) {
        this.logger.error('Failed to dispatch security OTP via Resend', err.stack);
        throw new InternalServerErrorException(err.message || 'Failed to dispatch security verification email');
      }
    } else {
      this.logger.warn(`[SIMULATED OTP DISPATCH] To: ${recipient} | Verification code: ${otp}`);
    }
  }
}

