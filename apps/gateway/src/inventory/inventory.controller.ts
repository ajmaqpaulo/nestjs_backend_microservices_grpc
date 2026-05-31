import {
  Body,
  Controller,
  Get,
  Inject,
  OnModuleInit,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

import { AuthGuard } from '../auth/auth.guard';

interface InventoryServiceGrpc {
  ListProducts(req: { limit: number }): Observable<{ items: unknown[] }>;
  GetProduct(req: { id: string }): Observable<unknown>;
  AdjustStock(req: { id: string; delta: number; reason: string }): Observable<unknown>;
}

@Controller('api/products')
@UseGuards(AuthGuard)
export class InventoryController implements OnModuleInit {
  private grpc!: InventoryServiceGrpc;

  constructor(@Inject('INVENTORY_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.grpc = this.client.getService<InventoryServiceGrpc>('InventoryService');
  }

  @Get()
  async list(@Query('limit') limitRaw?: string) {
    const limit = limitRaw ? parseInt(limitRaw, 10) : 50;
    return firstValueFrom(this.grpc.ListProducts({ limit }));
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    return firstValueFrom(this.grpc.GetProduct({ id }));
  }

  @Post(':id/adjust-stock')
  async adjust(@Param('id') id: string, @Body() body: { delta: number; reason: string }) {
    return firstValueFrom(this.grpc.AdjustStock({ id, delta: body.delta, reason: body.reason }));
  }
}
