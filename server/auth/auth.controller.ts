import {
  Controller,
  Post,
  Get,
  Body,
  Res,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService, SESSION_MAX_AGE_MS } from './auth.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { VerifyOtpDto, ResendOtpDto } from './dto/otp.dto';
import { AdminAuthGuard } from './guards/admin-auth.guard';
import { CurrentAdmin } from './decorators/current-admin.decorator';

@ApiTags('Admin Auth')
@Controller('api/admin/auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin login step 1 — verifies password and dispatches OTP' })
  @ApiResponse({ status: 200, description: 'OTP challenge initiated' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: AdminLoginDto) {
    return this.authService.initiateLogin(dto);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin login step 2 — verifies 6-digit OTP and establishes 1-hour session' })
  @ApiResponse({ status: 200, description: 'Authenticated successfully with 1-hour session' })
  @ApiResponse({ status: 401, description: 'Invalid or expired OTP' })
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ip = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];
    const result = await this.authService.verifyOtp(dto, ip, userAgent);

    const isProd = process.env.NODE_ENV === 'production';

    // Set secure HttpOnly cookie strictly limited to 1 hour (3600 seconds)
    res.cookie('admin_session', result.rawToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE_MS,
      path: '/',
    });

    return {
      success: true,
      admin: result.admin,
      expiresAt: result.expiresAt,
    };
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend OTP code for active challenge (subject to 60s cooldown)' })
  @ApiResponse({ status: 200, description: 'New OTP dispatched' })
  @ApiResponse({ status: 429, description: 'Cooldown active or max resends reached' })
  async resendOtp(@Body() dto: ResendOtpDto) {
    return this.authService.resendOtp(dto.challengeId);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin logout' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = req.cookies?.['admin_session'];
    await this.authService.logout(token);

    res.clearCookie('admin_session', {
      path: '/',
    });

    return { success: true };
  }

  @Get('me')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: 'Get current authenticated admin (enforces 1-hour absolute expiry)' })
  async getProfile(@CurrentAdmin() admin: any) {
    return { admin };
  }
}
