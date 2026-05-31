import {
  Body,
  Controller,
  Get,
  Inject,
  OnModuleInit,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

import { AuthGuard } from '../auth/auth.guard';

interface OrdersServiceGrpc {
  CreateOrder(req: { userId: string; items: unknown[] }): Observable<unknown>;
  GetOrder(req: { id: string }): Observable<unknown>;
  ListOrders(req: { userId: string; limit: number }): Observable<{ items: unknown[] }>;
}

@Controller('api/orders')
@UseGuards(AuthGuard)
export class OrdersController implements OnModuleInit {
  private grpc!: OrdersServiceGrpc;

  constructor(@Inject('ORDERS_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.grpc = this.client.getService<OrdersServiceGrpc>('OrdersService');
  }

  @Post()
  async create(@Req() req: { user?: { id: string } }, @Body() body: { items: Array<{ productId: string; qty: number; unitPrice: number }> }) {
    const userId = req.user?.id ?? '';
    return firstValueFrom(this.grpc.CreateOrder({ userId, items: body.items }));
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    return firstValueFrom(this.grpc.GetOrder({ id }));
  }

  @Get()
  async list(@Query('userId') userId?: string, @Query('limit') limitRaw?: string) {
    const limit = limitRaw ? parseInt(limitRaw, 10) : 50;
    return firstValueFrom(this.grpc.ListOrders({ userId: userId ?? '', limit }));
  }
}
