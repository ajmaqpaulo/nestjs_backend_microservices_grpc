import { Controller } from '@nestjs/common';
import { GrpcMethod, GrpcStreamMethod, RpcException } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';

import { DomainError, toRpcError } from '@common/errors';
import { ProductsService } from './products.service';
import { StockPublisherService, StockUpdate } from './stock-publisher.service';

@Controller()
export class InventoryGrpcController {
  constructor(
    private readonly products: ProductsService,
    private readonly publisher: StockPublisherService,
  ) {}

  @GrpcMethod('InventoryService', 'ListProducts')
  list(req: { limit: number }) {
    const items = this.products.list(req.limit ?? 50).map(toGrpc);
    return { items };
  }

  @GrpcMethod('InventoryService', 'GetProduct')
  get(req: { id: string }) {
    try {
      return toGrpc(this.products.get(req.id));
    } catch (err) {
      throw asRpc(err);
    }
  }

  @GrpcMethod('InventoryService', 'AdjustStock')
  async adjust(req: { id: string; delta: number; reason: string }) {
    try {
      const { product } = this.products.adjustStock(req.id, req.delta, req.reason);
      await this.publisher.publish({
        productId: product.id,
        newStockQty: product.stockQty,
        delta: req.delta,
        occurredAtMs: Date.now(),
        source: 'adjust-stock',
      });
      return toGrpc(product);
    } catch (err) {
      throw asRpc(err);
    }
  }

  /**
   * Server-streaming RPC. nestjs/microservices accepts a function that
   * returns an Observable; each emit becomes one frame on the wire.
   * The stream lives as long as the client keeps the gRPC channel open;
   * disconnection unsubscribes the rxjs chain automatically.
   */
  @GrpcStreamMethod('InventoryService', 'StreamStockUpdates')
  stream(req: { productId: string }): Observable<unknown> {
    const wantedId = (req.productId ?? '').trim();
    return this.publisher.updates$.pipe(
      filter((u) => wantedId === '' || u.productId === wantedId),
      map((u) => ({
        productId: u.productId,
        newStockQty: u.newStockQty,
        delta: u.delta,
        occurredAtMs: u.occurredAtMs,
        source: u.source,
      })),
    );
  }
}

function toGrpc(p: { id: string; sku: string; name: string; price: number; stockQty: number }) {
  return { id: p.id, sku: p.sku, name: p.name, price: p.price, stockQty: p.stockQty };
}

function asRpc(err: unknown): RpcException {
  if (err instanceof DomainError) return new RpcException(toRpcError(err));
  return new RpcException({ code: 13, message: 'internal', details: '{"code":"INTERNAL"}' });
}
