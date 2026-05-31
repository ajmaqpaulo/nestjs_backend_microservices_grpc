import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';

import { InvalidInputError, OrderNotFoundError } from '@common/errors';

export interface OrderItem {
  productId: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface OrderUpdate {
  orderId: string;
  status: Order['status'];
  occurredAtMs: number;
  reason: string;
}

@Injectable()
export class OrdersService {
  readonly updates$ = new Subject<OrderUpdate>();
  private readonly orders = new Map<string, Order>();

  create(userId: string, items: OrderItem[]): Order {
    if (!userId) throw new InvalidInputError('userId is required');
    if (!items || items.length === 0) throw new InvalidInputError('at least one item is required');

    const now = Date.now();
    const order: Order = {
      id: `o-${randomUUID().slice(0, 8)}`,
      userId,
      items: items.map((i) => ({
        productId: i.productId,
        qty: i.qty,
        unitPrice: i.unitPrice,
      })),
      totalAmount: items.reduce((acc, i) => acc + i.qty * i.unitPrice, 0),
      status: 'PENDING',
      createdAtMs: now,
      updatedAtMs: now,
    };
    this.orders.set(order.id, order);

    // Emit the creation as the first OrderUpdate so any subscriber that
    // joins later can replay history via `StreamOrderUpdates`.
    this.updates$.next({
      orderId: order.id,
      status: 'PENDING',
      occurredAtMs: now,
      reason: 'created',
    });
    return order;
  }

  get(id: string): Order {
    const o = this.orders.get(id);
    if (!o) throw new OrderNotFoundError(id);
    return o;
  }

  list(userId: string, limit: number): Order[] {
    let arr = Array.from(this.orders.values());
    if (userId) arr = arr.filter((o) => o.userId === userId);
    return arr.slice(0, Math.max(1, Math.min(200, limit || 50)));
  }

  /** Internal transition helper used by the stock-subscriber. */
  transition(orderId: string, status: Order['status'], reason: string): Order {
    const order = this.get(orderId);
    order.status = status;
    order.updatedAtMs = Date.now();
    this.updates$.next({
      orderId,
      status,
      occurredAtMs: order.updatedAtMs,
      reason,
    });
    return order;
  }
}
