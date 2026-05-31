import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger, INestApplication } from '@nestjs/common';

import { buildGrpcOptions, printBanner } from '@common/index';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  printBanner('09 . auth-svc . NestJS . gRPC :5091 . HTTP probes :5081');

  const httpPort = parseInt(process.env.AUTH_HTTP_PORT ?? '5081', 10);
  const grpcUrl = process.env.AUTH_GRPC_URL ?? '0.0.0.0:5091';

  const app: INestApplication = await NestFactory.create(AppModule);

  app.connectMicroservice(buildGrpcOptions('auth', 'auth.proto', grpcUrl), {
    inheritAppConfig: true,
  });

  await app.startAllMicroservices();
  await app.listen(httpPort);
  new Logger('Bootstrap').log(`auth-svc HTTP :${httpPort} - gRPC ${grpcUrl}`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
