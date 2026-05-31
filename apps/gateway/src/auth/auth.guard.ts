import { CanActivate, ExecutionContext, Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

interface AuthServiceGrpc {
  ValidateToken(req: { token: string }): Observable<{ valid: boolean; userId: string; email: string; roles: string[]; reason: string }>;
}

/**
 * Calls auth-svc.ValidateToken for every request the guard sees. The token
 * is taken from the `Authorization: Bearer <token>` header. On success the
 * decoded user is attached to `req.user`.
 */
@Injectable()
export class AuthGuard implements CanActivate, OnModuleInit {
  private grpc!: AuthServiceGrpc;

  constructor(@Inject('AUTH_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.grpc = this.client.getService<AuthServiceGrpc>('AuthService');
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const auth = (req.headers.authorization ?? '') as string;
    const token = auth.replace(/^Bearer\s+/i, '');
    if (!token) return false;

    const res = await firstValueFrom(this.grpc.ValidateToken({ token }));
    if (!res.valid) return false;
    req.user = { id: res.userId, email: res.email, roles: res.roles };
    return true;
  }
}
