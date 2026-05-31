import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';

import { buildGrpcOptions, printBanner } from '@common/index';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  printBanner('09 . inventory-svc . NestJS . gRPC :5092 . HTTP probes :5082 . streaming RPC');

  const httpPort = parseInt(process.env.INVENTORY_HTTP_PORT ?? '5082', 10);
  const grpcUrl = process.env.INVENTORY_GRPC_URL ?? '0.0.0.0:5092';

  const app = await NestFactory.create(AppModule);
  app.connectMicroservice(buildGrpcOptions('inventory', 'inventory.proto', grpcUrl), {
    inheritAppConfig: true,
  });

  await app.startAllMicroservices();
  await app.listen(httpPort);
  new Logger('Bootstrap').log(`inventory-svc HTTP :${httpPort} - gRPC ${grpcUrl}`);
}

bootstrap().catch((err) => { console.error(err); process.exit(1); });
