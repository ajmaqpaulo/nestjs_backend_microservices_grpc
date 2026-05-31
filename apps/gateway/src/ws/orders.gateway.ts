import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { Inject, OnModuleInit } from '@nestjs/common';
import type { Socket } from 'socket.io';
import { ClientGrpc } from '@nestjs/microservices';
import { Observable, Subscription } from 'rxjs';

import { BoundedBuffer } from './bounded-buffer';
import { wsFramesDropped } from '@common/metrics';

interface OrdersServiceGrpc {
  StreamOrderUpdates(req: { orderId: string }): Observable<unknown>;
}

@WebSocketGateway({ namespace: '/orders', cors: true })
export class OrdersWsGateway implements OnGatewayDisconnect, OnModuleInit {
  private grpc!: OrdersServiceGrpc;
  private readonly subs = new Map<string, Subscription>();

  constructor(@Inject('ORDERS_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.grpc = this.client.getService<OrdersServiceGrpc>('OrdersService');
  }

  handleDisconnect(client: Socket): void {
    const sub = this.subs.get(client.id);
    if (sub) {
      sub.unsubscribe();
      this.subs.delete(client.id);
    }
  }

  @SubscribeMessage('subscribe')
  onSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { orderId?: string },
  ): { ok: true } {
    const orderId = (body?.orderId ?? '').trim();
    const buffer = new BoundedBuffer<unknown>(16);

    const stream$ = this.grpc.StreamOrderUpdates({ orderId });
    const sub = stream$.subscribe({
      next: (frame) => {
        buffer.push(frame);
        for (const f of buffer.drain()) {
          if (!client.connected) return;
          client.emit('update', f);
        }
        if (buffer.dropped > 0) {
          wsFramesDropped.inc(buffer.dropped);
          buffer.dropped = 0;
        }
      },
      error: (err) => client.emit('error', { message: (err as Error).message }),
      complete: () => client.disconnect(true),
    });
    this.subs.set(client.id, sub);
    return { ok: true };
  }
}
