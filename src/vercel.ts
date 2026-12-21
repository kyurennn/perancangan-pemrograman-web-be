import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

type RequestHandler = (req: Request, res: Response) => void;
let cachedHandler: Promise<RequestHandler> | null = null;

async function createHandler(): Promise<RequestHandler> {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());

  const corsOrigin = process.env.CORS_ORIGIN?.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: corsOrigin && corsOrigin.length > 0 ? corsOrigin : 'http://localhost:5173',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  await app.init();
  return app.getHttpAdapter().getInstance() as RequestHandler;
}

export default async function handler(req: Request, res: Response) {
  if (!cachedHandler) {
    cachedHandler = createHandler().catch((err) => {
      cachedHandler = null;
      throw err;
    });
  }
  const instance = await cachedHandler;
  return instance(req, res);
}
