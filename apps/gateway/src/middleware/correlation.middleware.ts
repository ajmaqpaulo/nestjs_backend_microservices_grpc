import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { correlationMiddleware } from '@common/correlation';

@Injectable()
export class CorrelationMiddleware implements NestMiddleware {
  private readonly inner = correlationMiddleware();
  use(req: Request, res: Response, next: NextFunction): void {
    this.inner(req, res, next);
  }
}
