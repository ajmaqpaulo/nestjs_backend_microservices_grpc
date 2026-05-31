import { Module, Controller, Get, Header } from '@nestjs/common';
import { Counter, Histogram, Registry, collectDefaultMetrics } from 'prom-client';

const registry = new Registry();
collectDefaultMetrics({ register: registry, prefix: 'grpc_demo_' });

export const httpRequests = new Counter({
  name: 'grpc_demo_http_requests_total',
  help: 'HTTP requests handled',
  labelNames: ['method', 'route', 'status'] as const,
  registers: [registry],
});

export const grpcCalls = new Counter({
  name: 'grpc_demo_grpc_calls_total',
  help: 'gRPC calls handled',
  labelNames: ['service', 'method', 'status'] as const,
  registers: [registry],
});

export const grpcDuration = new Histogram({
  name: 'grpc_demo_grpc_call_seconds',
  help: 'gRPC call duration',
  labelNames: ['service', 'method'] as const,
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [registry],
});

export const wsConnections = new Counter({
  name: 'grpc_demo_ws_connections_total',
  help: 'WebSocket connections opened',
  registers: [registry],
});

export const wsFramesDropped = new Counter({
  name: 'grpc_demo_ws_frames_dropped_total',
  help: 'WebSocket frames dropped due to backpressure',
  registers: [registry],
});

@Controller()
export class MetricsController {
  @Get('metrics')
  @Header('Content-Type', registry.contentType)
  async metrics(): Promise<string> {
    return registry.metrics();
  }
}

@Module({
  controllers: [MetricsController],
})
export class MetricsModule {}
