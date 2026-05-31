import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

import { buildGrpcOptions } from '@common/index';
import { AuthModule } from '../auth/auth.module';
import { OrdersController } from './orders.controller';

@Module({
  imports: [
    AuthModule,
    ClientsModule.registerAsync([
      {
        name: 'ORDERS_PACKAGE',
        useFactory: () =>
          buildGrpcOptions('orders', 'orders.proto', process.env.ORDERS_GRPC_URL ?? 'localhost:5093'),
      },
    ]),
  ],
  controllers: [OrdersController],
  exports: [ClientsModule],
})
export class OrdersModule {}
