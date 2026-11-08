import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
  Inject,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { VerifyOtpDto } from './dto/otp.dto';

// Strict 1-hour absolute session lifetime (3600 seconds)
export const SESSION_MAX_AGE_SECONDS = 3600;
export const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;

export const OTP_CONFIG = {
  LENGTH: 6,
  EXPIRATION_SECONDS: Number(process.env.OTP_EXPIRATION_SECONDS) || 300, // 5 minutes
  MAX_ATTEMPTS: Number(process.env.OTP_MAX_ATTEMPTS) || 5,
  RESEND_COOLDOWN_SECONDS: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60,
  MAX_RESENDS: Number(process.env.OTP_MAX_RESENDS) || 3,
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly otpHashSecret: string;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(EmailService) private readonly emailService: EmailService,
  ) {
    this.otpHashSecret =
      process.env.OTP_HASH_SECRET ||
      'fallback-otp-secret-must-be-configured-in-production-2026';
    if (!process.env.OTP_HASH_SECRET) {
      this.logger.warn('OTP_HASH_SECRET not set in environment. Using fallback HMAC secret.');
    }
  }

  // --- CRYPTO UTILITIES ---

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private hashOtp(otp: string): string {
    return crypto
      .createHmac('sha256', this.otpHashSecret)
      .update(otp)
      .digest('hex');
  }

  private generateCryptographicOtp(): string {
    return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  private verifyTimingSafe(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  // --- STEP 1: VERIFY CREDENTIALS & ISSUE OTP ---

  async initiateLogin(dto: AdminLoginDto) {
    const admin = await this.prisma.admin.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (!admin) {
      throw new UnauthorizedException('Invalid email or master password');
    }

    const isMatch = await argon2.verify(admin.passwordHash, dto.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or master password');
    }

    // Invalidate any existing unconsumed challenges for this admin
    await this.prisma.adminOtpChallenge.updateMany({
      where: { adminId: admin.id, consumedAt: null },
      data: { consumedAt: new Date(0) }, // mark expired/consumed
    });

    // Generate cryptographic 6-digit OTP
    const rawOtp = this.generateCryptographicOtp();
    const codeHash = this.hashOtp(rawOtp);
    const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_SECONDS * 1000);

    const challenge = await this.prisma.adminOtpChallenge.create({
      data: {
        adminId: admin.id,
        codeHash,
        expiresAt,
        attempts: 0,
        resendCount: 0,
        lastSentAt: new Date(),
      },
    });

    // Dispatch verification code to registered admin email via Resend
    await this.emailService.sendAdminLoginOtp(admin.email, rawOtp, expiresAt);

    this.logger.log(`OTP Challenge initiated for admin: ${admin.email}`);

    // Mask admin email for frontend hint (e.g. r***7@gmail.com)
    const [userPart, domainPart] = admin.email.split('@');
    const maskedEmail =
      userPart.length > 2
        ? `${userPart[0]}***${userPart[userPart.length - 1]}@${domainPart}`
        : admin.email;

    return {
      status: 'OTP_REQUIRED',
      challengeId: challenge.id,
      maskedEmail,
      expiresInSeconds: OTP_CONFIG.EXPIRATION_SECONDS,
      cooldownSeconds: OTP_CONFIG.RESEND_COOLDOWN_SECONDS,
      message: 'A verification code has been dispatched to your administrator email.',
    };
  }

  // --- STEP 2: VERIFY OTP & CREATE STRICT 1-HOUR SESSION ---

  async verifyOtp(dto: VerifyOtpDto, ipAddress?: string, userAgent?: string) {
    const challenge = await this.prisma.adminOtpChallenge.findUnique({
      where: { id: dto.challengeId },
      include: { admin: true },
    });

    if (!challenge) {
      throw new UnauthorizedException('Invalid or expired verification challenge');
    }

    if (challenge.consumedAt) {
      throw new UnauthorizedException('This verification code has already been consumed');
    }

    if (new Date() > challenge.expiresAt) {
      throw new UnauthorizedException('Verification code has expired. Please request a new code.');
    }

    if (challenge.attempts >= OTP_CONFIG.MAX_ATTEMPTS) {
      throw new UnauthorizedException('Maximum verification attempts exceeded. Please initiate a new login.');
    }

    // Increment attempt counter atomically
    await this.prisma.adminOtpChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });

    // Verify OTP using HMAC timing-safe comparison
    const inputHash = this.hashOtp(dto.code);
    const isValid = this.verifyTimingSafe(inputHash, challenge.codeHash);

    if (!isValid) {
      const remaining = OTP_CONFIG.MAX_ATTEMPTS - (challenge.attempts + 1);
      throw new UnauthorizedException(
        remaining > 0
          ? `Invalid verification code. ${remaining} attempt(s) remaining.`
          : 'Invalid verification code. Maximum attempts exceeded.',
      );
    }

    // Mark challenge consumed
    await this.prisma.adminOtpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });

    // CREATE STRICT 1-HOUR AUTHENTICATED SESSION
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_MS);

    // Invalidate previous sessions for clean single-session security
    await this.prisma.adminSession.deleteMany({
      where: { adminId: challenge.adminId },
    }).catch(() => {});

    await this.prisma.adminSession.create({
      data: {
        tokenHash,
        adminId: challenge.adminId,
        expiresAt,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      },
    });

    this.logger.log(`Admin session authenticated with strict 1-hour expiry: ${challenge.admin.email}`);

    return {
      rawToken,
      expiresAt,
      maxAge: SESSION_MAX_AGE_MS,
      admin: {
        id: challenge.admin.id,
        email: challenge.admin.email,
        name: challenge.admin.name,
      },
    };
  }

  // --- STEP 3: RESEND OTP ---

  async resendOtp(challengeId: string) {
    const challenge = await this.prisma.adminOtpChallenge.findUnique({
      where: { id: challengeId },
      include: { admin: true },
    });

    if (!challenge || challenge.consumedAt) {
      throw new BadRequestException('Invalid or expired challenge');
    }

    if (challenge.resendCount >= OTP_CONFIG.MAX_RESENDS) {
      throw new HttpException(
        'Maximum resend attempts reached. Please start a new login.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const now = Date.now();
    const lastSent = challenge.lastSentAt ? challenge.lastSentAt.getTime() : 0;
    const elapsedSeconds = Math.floor((now - lastSent) / 1000);

    if (elapsedSeconds < OTP_CONFIG.RESEND_COOLDOWN_SECONDS) {
      const waitTime = OTP_CONFIG.RESEND_COOLDOWN_SECONDS - elapsedSeconds;
      throw new HttpException(
        `Please wait ${waitTime} seconds before requesting a new code.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Generate new OTP & update challenge
    const rawOtp = this.generateCryptographicOtp();
    const codeHash = this.hashOtp(rawOtp);
    const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_SECONDS * 1000);

    const updated = await this.prisma.adminOtpChallenge.update({
      where: { id: challenge.id },
      data: {
        codeHash,
        expiresAt,
        attempts: 0, // Reset attempts for new code
        resendCount: { increment: 1 },
        lastSentAt: new Date(),
      },
    });

    await this.emailService.sendAdminLoginOtp(challenge.admin.email, rawOtp, expiresAt);

    this.logger.log(`New OTP code resent for admin: ${challenge.admin.email}`);

    return {
      success: true,
      challengeId: updated.id,
      expiresInSeconds: OTP_CONFIG.EXPIRATION_SECONDS,
      cooldownSeconds: OTP_CONFIG.RESEND_COOLDOWN_SECONDS,
      message: 'A new verification code has been sent.',
    };
  }

  // --- SESSION VALIDATION (STRICT 1-HOUR ABSOLUTE EXPIRATION) ---

  async validateSession(rawToken: string) {
    if (!rawToken) {
      throw new UnauthorizedException('Session token missing');
    }

    const tokenHash = this.hashToken(rawToken);
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { admin: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    // STRICT CHECK: Does not refresh or extend the session!
    if (new Date() > session.expiresAt) {
      await this.prisma.adminSession.delete({ where: { id: session.id } }).catch(() => {});
      throw new UnauthorizedException('Session has expired (1-hour limit reached). Please log in again.');
    }

    return {
      id: session.admin.id,
      email: session.admin.email,
      name: session.admin.name,
      sessionExpiresAt: session.expiresAt,
    };
  }

  // --- LOGOUT ---

  async logout(rawToken?: string) {
    if (rawToken) {
      const tokenHash = this.hashToken(rawToken);
      await this.prisma.adminSession.deleteMany({
        where: { tokenHash },
      }).catch(() => {});
    }
    return { success: true };
  }
}
