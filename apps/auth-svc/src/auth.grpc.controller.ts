import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';

import { InvalidCredentialsError, TokenExpiredError, TokenRevokedError, toRpcError } from '@common/errors';
import { UsersService } from './users.service';
import { JwtService } from './jwt.service';
import { DenylistService } from './denylist.service';

@Controller()
export class AuthGrpcController {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly denylist: DenylistService,
  ) {}

  @GrpcMethod('AuthService', 'Login')
  async login(req: { email: string; password: string }) {
    const user = this.users.findByEmail((req.email ?? '').trim().toLowerCase());
    if (!user || user.password !== req.password) {
      throw new RpcException(toRpcError(new InvalidCredentialsError()));
    }
    const { token, expiresInSeconds } = this.jwt.issue(user);
    return {
      accessToken: token,
      expiresInSeconds,
      user: { id: user.id, email: user.email, roles: user.roles },
    };
  }

  @GrpcMethod('AuthService', 'ValidateToken')
  async validate(req: { token: string }) {
    if (!req.token) {
      return { valid: false, userId: '', email: '', roles: [], reason: 'empty_token' };
    }
    try {
      const decoded = this.jwt.verify(req.token);
      if (await this.denylist.isRevoked(decoded.jti)) {
        return { valid: false, userId: '', email: '', roles: [], reason: 'revoked' };
      }
      return {
        valid: true,
        userId: decoded.userId,
        email: decoded.email,
        roles: decoded.roles,
        reason: '',
      };
    } catch (err) {
      const message = (err as Error).message ?? 'invalid';
      return { valid: false, userId: '', email: '', roles: [], reason: message };
    }
  }

  @GrpcMethod('AuthService', 'Logout')
  async logout(req: { token: string }) {
    try {
      const decoded = this.jwt.verify(req.token);
      // Best-effort: revoke for the remaining lifetime. We have to estimate
      // since jwt.verify already validated exp; assume up to 15 min.
      await this.denylist.revoke(decoded.jti, 60 * 15);
      return { revoked: true };
    } catch {
      return { revoked: false };
    }
  }
}
