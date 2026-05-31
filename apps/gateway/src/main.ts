import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import helmet from 'helmet';

import { printBanner } from '@common/index';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  printBanner('09 . gateway . NestJS . REST :4090 . WebSocket /stock + /orders');

  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.enableCors({ origin: true, credentials: true, exposedHeaders: ['X-Request-Id'] });
  app.enableShutdownHooks();

  const port = parseInt(process.env.GATEWAY_PORT ?? '4090', 10);
  await app.listen(port);
  new Logger('Bootstrap').log(`gateway listening on :${port}`);
}

bootstrap().catch((err) => { console.error(err); process.exit(1); });
