import { Body, Controller, Inject, OnModuleInit, Post, Req } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import type { Request } from 'express';
import { firstValueFrom, Observable } from 'rxjs';

interface AuthServiceGrpc {
  Login(req: { email: string; password: string }): Observable<unknown>;
  ValidateToken(req: { token: string }): Observable<unknown>;
  Logout(req: { token: string }): Observable<unknown>;
}

@Controller('api/auth')
export class AuthController implements OnModuleInit {
  private grpc!: AuthServiceGrpc;

  constructor(@Inject('AUTH_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.grpc = this.client.getService<AuthServiceGrpc>('AuthService');
  }

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    return firstValueFrom(this.grpc.Login(body));
  }

  @Post('logout')
  async logout(@Req() req: Request) {
    const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    return firstValueFrom(this.grpc.Logout({ token }));
  }
}
