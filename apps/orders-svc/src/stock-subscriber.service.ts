import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

import { OrdersService } from './orders.service';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

interface StockUpdate {
  productId: string;
  newStockQty: number;
  delta: number;
  occurredAtMs: number;
  source: string;
}

/**
 * Listens on the Redis `stock:updates` channel and reacts to stock events.
 * For the demo: when stock hits zero we mark any matching PENDING orders
 * as CANCELLED with reason `out_of_stock`. Real systems would obviously
 * model this differently — the point here is showing the cross-service
 * coupling via pub/sub without a direct gRPC dependency.
 */
@Injectable()
export class StockSubscriberService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(StockSubscriberService.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly orders: OrdersService,
  ) {}

  onModuleInit(): void {
    this.redis.subscribe('stock:updates').catch((err) =>
      this.log.error(`subscribe failed: ${(err as Error).message}`),
    );
    this.redis.on('message', (_channel, raw) => {
      try {
        const evt = JSON.parse(raw) as StockUpdate;
        if (evt.newStockQty <= 0) {
          this.cancelOrdersFor(evt.productId);
        }
      } catch {
        // ignore malformed
      }
    });
  }

  private cancelOrdersFor(productId: string): void {
    for (const order of this.orders.list('', 1000)) {
      if (order.status !== 'PENDING') continue;
      if (order.items.some((i) => i.productId === productId)) {
        try {
          this.orders.transition(order.id, 'CANCELLED', `out_of_stock:${productId}`);
        } catch (err) {
          this.log.warn(`cancel failed for ${order.id}: ${(err as Error).message}`);
        }
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit().catch(() => undefined);
  }
}
