import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import type { Response, Request } from 'express';

interface RpcErrorShape {
  code?: number;
  message?: string;
  details?: string;
}

/**
 * The gRPC clients throw an error whose payload mirrors what the .proto
 * server attached. We unpack it and translate to HTTP problem details with
 * the stable string `code` the service originally sent.
 */
@Catch()
export class RpcToHttpFilter implements ExceptionFilter {
  private readonly log = new Logger(RpcToHttpFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request & { requestId?: string }>();

    const err = exception as RpcErrorShape;
    let stableCode = 'INTERNAL';
    let message = err?.message ?? 'Internal error';
    try {
      if (err?.details) {
        const parsed = JSON.parse(err.details);
        stableCode = parsed.code ?? stableCode;
        message = parsed.message ?? message;
      }
    } catch {
      // ignore
    }

    const httpStatus = grpcToHttp(err?.code);
    if (httpStatus >= 500) {
      this.log.error({ exception }, 'gateway internal error');
    }

    res.status(httpStatus).json({
      code: stableCode,
      message,
      requestId: req.requestId,
    });
  }
}

function grpcToHttp(code?: number): number {
  switch (code) {
    case 3: return 400;   // INVALID_ARGUMENT
    case 5: return 404;   // NOT_FOUND
    case 7: return 403;   // PERMISSION_DENIED
    case 9: return 409;   // FAILED_PRECONDITION
    case 16: return 401;  // UNAUTHENTICATED
    default: return 500;
  }
}
