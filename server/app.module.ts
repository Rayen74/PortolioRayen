import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { StorageModule } from './storage/storage.module';
import { MediaModule } from './media/media.module';
import { CvModule } from './cv/cv.module';
import { ChatModule } from './chat/chat.module';
import { EmailModule } from './email/email.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ProjectsModule,
    StorageModule,
    MediaModule,
    CvModule,
    ChatModule,
    EmailModule,
    HealthModule,
  ],
})
export class AppModule {}

