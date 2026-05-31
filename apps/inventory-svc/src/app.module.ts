import { Module } from '@nestjs/common';
import { Redis } from 'ioredis';

import { MetricsModule } from '@common/metrics';
import { ProductsService } from './products.service';
import { StockPublisherService, REDIS_CLIENT } from './stock-publisher.service';
import { InventoryGrpcController } from './inventory.grpc.controller';
import { HealthController } from './health/health.controller';

@Module({
  imports: [MetricsModule],
  controllers: [InventoryGrpcController, HealthController],
  providers: [
    ProductsService,
    StockPublisherService,
    {
      provide: REDIS_CLIENT,
      useFactory: () => new Redis(process.env.REDIS_URL ?? 'redis://localhost:6381', {
        maxRetriesPerRequest: 3,
      }),
    },
  ],
})
export class AppModule {}
