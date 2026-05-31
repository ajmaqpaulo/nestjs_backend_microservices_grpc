import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { Subject } from 'rxjs';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

export interface StockUpdate {
  productId: string;
  newStockQty: number;
  delta: number;
  occurredAtMs: number;
  source: string;
}

/**
 * Two roles in one class for symmetry with the inventory model:
 *   1. Publishes StockUpdates to a Redis Pub/Sub channel so orders-svc can
 *      react across processes.
 *   2. Exposes a local RxJS Subject<StockUpdate> consumed by the gRPC
 *      StreamStockUpdates server-streaming RPC — that subject is fed by
 *      EVERY adjustment originating in this process AND by Redis pub/sub
 *      messages from other inventory-svc replicas.
 */
@Injectable()
export class StockPublisherService implements OnModuleDestroy {
  readonly updates$ = new Subject<StockUpdate>();
  private readonly sub: Redis;

  constructor(@Inject(REDIS_CLIENT) private readonly pub: Redis) {
    // ioredis pub/sub requires a SEPARATE connection for the subscribe role.
    this.sub = pub.duplicate();
    this.sub.subscribe('stock:updates');
    this.sub.on('message', (_channel, raw) => {
      try {
        const evt = JSON.parse(raw) as StockUpdate;
        this.updates$.next(evt);
      } catch {
        // ignore malformed messages
      }
    });
  }

  async publish(evt: StockUpdate): Promise<void> {
    await this.pub.publish('stock:updates', JSON.stringify(evt));
    // We do NOT push to `updates$` locally; the message will arrive back via
    // our own Redis subscription, ensuring exactly one path for every
    // observer regardless of which replica handled the adjustment.
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled([this.sub.quit(), this.pub.quit()]);
    this.updates$.complete();
  }
}
