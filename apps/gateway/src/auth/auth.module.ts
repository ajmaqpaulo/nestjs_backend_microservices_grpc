import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

import { buildGrpcOptions } from '@common/index';
import { AuthController } from './auth.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'AUTH_PACKAGE',
        useFactory: () =>
          buildGrpcOptions('auth', 'auth.proto', process.env.AUTH_GRPC_URL ?? 'localhost:5091'),
      },
    ]),
  ],
  controllers: [AuthController],
  exports: [ClientsModule],
})
export class AuthModule {}
