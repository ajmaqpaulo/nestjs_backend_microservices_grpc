import { Controller } from '@nestjs/common';
import { GrpcMethod, GrpcStreamMethod, RpcException } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { filter } from 'rxjs/operators';

import { DomainError, toRpcError } from '@common/errors';
import { Order, OrdersService } from './orders.service';

@Controller()
export class OrdersGrpcController {
  constructor(private readonly orders: OrdersService) {}

  @GrpcMethod('OrdersService', 'CreateOrder')
  create(req: { userId: string; items: Array<{ productId: string; qty: number; unitPrice: number }> }) {
    try {
      return toGrpc(this.orders.create(req.userId, req.items));
    } catch (err) {
      throw asRpc(err);
    }
  }

  @GrpcMethod('OrdersService', 'GetOrder')
  get(req: { id: string }) {
    try {
      return toGrpc(this.orders.get(req.id));
    } catch (err) {
      throw asRpc(err);
    }
  }

  @GrpcMethod('OrdersService', 'ListOrders')
  list(req: { userId: string; limit: number }) {
    return { items: this.orders.list(req.userId ?? '', req.limit ?? 50).map(toGrpc) };
  }

  @GrpcStreamMethod('OrdersService', 'StreamOrderUpdates')
  stream(req: { orderId: string }): Observable<unknown> {
    const wantedId = (req.orderId ?? '').trim();
    return this.orders.updates$.pipe(
      filter((u) => wantedId === '' || u.orderId === wantedId),
    );
  }
}

function toGrpc(o: Order) {
  return {
    id: o.id,
    userId: o.userId,
    items: o.items,
    totalAmount: o.totalAmount,
    status: o.status,
    createdAtMs: o.createdAtMs,
    updatedAtMs: o.updatedAtMs,
  };
}

function asRpc(err: unknown): RpcException {
  if (err instanceof DomainError) return new RpcException(toRpcError(err));
  return new RpcException({ code: 13, message: 'internal', details: '{"code":"INTERNAL"}' });
}
