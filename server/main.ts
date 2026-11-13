import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import express, { Request, Response, NextFunction } from 'express';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

dotenv.config();


async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, {
    cors: {
      origin: [process.env.FRONTEND_URL || 'http://localhost:5173', 'http://localhost:3000'],
      credentials: true,
    },
  });

  const expressApp = app.getHttpAdapter().getInstance();

  // Middleware
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  // Serve static public folder (assets, CV, etc.)
  expressApp.use(express.static(path.resolve(process.cwd(), 'public')));

  // Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('Rayen Chaaben Portfolio & CMS API')
    .setDescription('Production REST API for portfolio content management, authentication, media, and transactional emails.')
    .setVersion('1.0')
    .addTag('Projects')
    .addTag('Categories')
    .addTag('Technologies')
    .addTag('Media')
    .addTag('Admin Auth')
    .addTag('Contact')
    .addTag('Chat')
    .addTag('CV')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Vite Dev Middleware or Production Static Serving
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    // Ensure Vite only handles non-API and non-CV requests so NestJS controllers handle /api/*
    expressApp.use((req: Request, res: Response, next: NextFunction) => {
      if (
        req.url.startsWith('/api') ||
        req.url === '/CV.pdf' ||
        req.url === '/Rayen_Chaaben_CV.pdf'
      ) {
        return next();
      }
      vite.middlewares(req, res, next);
    });
    logger.log('Vite middleware mounted for development');
  } else {
    expressApp.use(express.static(path.resolve(process.cwd(), 'dist')));
    expressApp.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.url.startsWith('/api')) return next();
      res.sendFile(path.resolve(process.cwd(), 'dist/index.html'));
    });
  }

  await app.listen(port, '0.0.0.0');
  logger.log(`Server listening on port ${port} (${isProd ? 'production' : 'development'})`);
  logger.log(`Swagger OpenAPI documentation available at http://localhost:${port}/api/docs`);
}

bootstrap();

