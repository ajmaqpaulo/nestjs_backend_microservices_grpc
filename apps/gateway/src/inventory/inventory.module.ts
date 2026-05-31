import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

import { buildGrpcOptions } from '@common/index';
import { AuthModule } from '../auth/auth.module';
import { InventoryController } from './inventory.controller';

@Module({
  imports: [
    AuthModule,
    ClientsModule.registerAsync([
      {
        name: 'INVENTORY_PACKAGE',
        useFactory: () =>
          buildGrpcOptions('inventory', 'inventory.proto', process.env.INVENTORY_GRPC_URL ?? 'localhost:5092'),
      },
    ]),
  ],
  controllers: [InventoryController],
  exports: [ClientsModule],
})
export class InventoryModule {}
