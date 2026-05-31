import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { Inject, OnModuleInit } from '@nestjs/common';
import type { Socket } from 'socket.io';
import { ClientGrpc } from '@nestjs/microservices';
import { Observable, Subscription } from 'rxjs';

import { wsConnections, wsFramesDropped } from '@common/metrics';
import { BoundedBuffer } from './bounded-buffer';

interface InventoryServiceGrpc {
  StreamStockUpdates(req: { productId: string }): Observable<unknown>;
}

/**
 * WS namespace `/stock`. The client emits `subscribe { productId }`; we
 * open a server-streaming gRPC call against inventory-svc and pump frames
 * back to the socket through a bounded buffer.
 */
@WebSocketGateway({ namespace: '/stock', cors: true })
export class StockWsGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  private grpc!: InventoryServiceGrpc;
  private readonly subs = new Map<string, Subscription>();

  constructor(@Inject('INVENTORY_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.grpc = this.client.getService<InventoryServiceGrpc>('InventoryService');
  }

  handleConnection(client: Socket): void {
    wsConnections.inc();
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
    @MessageBody() body: { productId?: string },
  ): { ok: true } {
    const productId = (body?.productId ?? '').trim();
    const buffer = new BoundedBuffer<unknown>(16);

    const stream$ = this.grpc.StreamStockUpdates({ productId });
    const sub = stream$.subscribe({
      next: (frame) => {
        buffer.push(frame);
        const drained = buffer.drain();
        for (const f of drained) {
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
