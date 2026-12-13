import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import compression from 'compression';
import { AppModule } from './app.module.js';
import { parseCorsOrigins } from './common/cors-origins.js';
import { createValidationPipe } from './common/validation.js';

// Shared by main.ts and the e2e tests so both run the exact same app setup.
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.enableCors({ origin: parseCorsOrigins(process.env.CORS_ORIGIN) });
  // A page of 20 events is about 5 KB of JSON; gzip cuts that several times over.
  app.use(compression());
  app.enableShutdownHooks();
  return app;
}
