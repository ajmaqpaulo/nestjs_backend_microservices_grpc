import { Module } from '@nestjs/common';
import { Redis } from 'ioredis';

import { MetricsModule } from '@common/metrics';
import { OrdersService } from './orders.service';
import { StockSubscriberService, REDIS_CLIENT } from './stock-subscriber.service';
import { OrdersGrpcController } from './orders.grpc.controller';
import { HealthController } from './health/health.controller';

@Module({
  imports: [MetricsModule],
  controllers: [OrdersGrpcController, HealthController],
  providers: [
    OrdersService,
    StockSubscriberService,
    {
      provide: REDIS_CLIENT,
      useFactory: () => new Redis(process.env.REDIS_URL ?? 'redis://localhost:6381', {
        maxRetriesPerRequest: 3,
      }),
    },
  ],
})
export class AppModule {}
