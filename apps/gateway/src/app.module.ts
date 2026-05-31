import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { MetricsModule } from '@common/metrics';
import { AuthModule } from './auth/auth.module';
import { InventoryModule } from './inventory/inventory.module';
import { OrdersModule } from './orders/orders.module';
import { StockWsGateway } from './ws/stock.gateway';
import { OrdersWsGateway } from './ws/orders.gateway';
import { HealthController } from './health/health.controller';
import { CorrelationMiddleware } from './middleware/correlation.middleware';
import { RpcToHttpFilter } from './filters/rpc-to-http.filter';

@Module({
  imports: [MetricsModule, AuthModule, InventoryModule, OrdersModule],
  controllers: [HealthController],
  providers: [
    StockWsGateway,
    OrdersWsGateway,
    { provide: APP_FILTER, useClass: RpcToHttpFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationMiddleware).forRoutes('*');
  }
}
