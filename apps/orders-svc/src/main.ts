import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';

import { buildGrpcOptions, printBanner } from '@common/index';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  printBanner('09 . orders-svc . NestJS . gRPC :5093 . HTTP probes :5083 . streaming RPC');

  const httpPort = parseInt(process.env.ORDERS_HTTP_PORT ?? '5083', 10);
  const grpcUrl = process.env.ORDERS_GRPC_URL ?? '0.0.0.0:5093';

  const app = await NestFactory.create(AppModule);
  app.connectMicroservice(buildGrpcOptions('orders', 'orders.proto', grpcUrl), {
    inheritAppConfig: true,
  });

  await app.startAllMicroservices();
  await app.listen(httpPort);
  new Logger('Bootstrap').log(`orders-svc HTTP :${httpPort} - gRPC ${grpcUrl}`);
}

bootstrap().catch((err) => { console.error(err); process.exit(1); });
