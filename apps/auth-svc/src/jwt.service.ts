import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as jwt from 'jsonwebtoken';

import { User } from './users.service';

const SECRET = process.env.JWT_SECRET ?? 'dev-only-do-not-use-in-prod-32+chars-1234567';
const TTL_SECONDS = 60 * 15;

@Injectable()
export class JwtService {
  issue(user: User): { token: string; expiresInSeconds: number; jti: string } {
    const jti = randomBytes(8).toString('hex');
    const token = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        roles: user.roles,
        jti,
      },
      SECRET,
      { algorithm: 'HS256', expiresIn: TTL_SECONDS },
    );
    return { token, expiresInSeconds: TTL_SECONDS, jti };
  }

  verify(token: string): { userId: string; email: string; roles: string[]; jti: string } {
    const decoded = jwt.verify(token, SECRET) as jwt.JwtPayload;
    return {
      userId: String(decoded.sub ?? ''),
      email: String(decoded.email ?? ''),
      roles: Array.isArray(decoded.roles) ? decoded.roles.map(String) : [],
      jti: String(decoded.jti ?? ''),
    };
  }
}
