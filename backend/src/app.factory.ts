import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import compression from 'compression';
import { AppModule } from './app.module.js';
import { createValidationPipe } from './common/validation.js';

// Shared by main.ts and the e2e tests so both run the exact same app setup.
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.enableCors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' });
  // A page of 20 events is about 5 KB of JSON; gzip cuts that several times over.
  app.use(compression());
  app.enableShutdownHooks();
  return app;
}
