import { Injectable, UnauthorizedException, Logger, Inject } from '@nestjs/common';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AdminLoginDto } from './dto/admin-login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly sessionMaxAge = Number(process.env.SESSION_MAX_AGE) || 604800000; // 7 days in ms

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  async login(dto: AdminLoginDto, ipAddress?: string, userAgent?: string) {
    const admin = await this.prisma.admin.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (!admin) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await argon2.verify(admin.passwordHash, dto.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate cryptographically secure random session token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + this.sessionMaxAge);

    await this.prisma.adminSession.create({
      data: {
        tokenHash,
        adminId: admin.id,
        expiresAt,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      },
    });

    this.logger.log(`Admin authenticated: ${admin.email}`);

    return {
      rawToken,
      expiresAt,
      maxAge: this.sessionMaxAge,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
      },
    };
  }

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

    if (new Date() > session.expiresAt) {
      await this.prisma.adminSession.delete({ where: { id: session.id } }).catch(() => {});
      throw new UnauthorizedException('Session has expired');
    }

    return {
      id: session.admin.id,
      email: session.admin.email,
      name: session.admin.name,
    };
  }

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
