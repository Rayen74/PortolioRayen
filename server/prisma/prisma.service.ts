import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    let retries = 5;
    while (retries > 0) {
      try {
        await this.$connect();
        this.logger.log('Connected to Neon PostgreSQL database.');
        break;
      } catch (err: any) {
        retries--;
        this.logger.warn(
          `Database connection attempt failed (${err.message}). Retrying... (${retries} attempts left)`,
        );
        if (retries === 0) {
          throw err;
        }
        // Wait 2.5 seconds before retrying to allow Neon compute to resume from suspend
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

