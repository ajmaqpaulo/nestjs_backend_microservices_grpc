import { Module } from '@nestjs/common';
import { Redis } from 'ioredis';

import { MetricsModule } from '@common/metrics';
import { AuthGrpcController } from './auth.grpc.controller';
import { UsersService } from './users.service';
import { JwtService } from './jwt.service';
import { DenylistService, REDIS_CLIENT } from './denylist.service';
import { HealthController } from './health/health.controller';

@Module({
  imports: [MetricsModule],
  controllers: [AuthGrpcController, HealthController],
  providers: [
    UsersService,
    JwtService,
    DenylistService,
    {
      provide: REDIS_CLIENT,
      useFactory: () => new Redis(process.env.REDIS_URL ?? 'redis://localhost:6381', {
        maxRetriesPerRequest: 3,
      }),
    },
  ],
})
export class AppModule {}
