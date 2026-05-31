import { randomBytes } from 'node:crypto';
import { Metadata } from '@grpc/grpc-js';
import type { NextFunction, Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * HTTP middleware that mints/echoes an X-Request-Id and stores it on the
 * request object so the gateway can forward it as gRPC metadata.
 */
export function correlationMiddleware() {
  return (req: Request, res: Response, next: NextFunction): void => {
    let id = req.headers[REQUEST_ID_HEADER];
    if (Array.isArray(id)) id = id[0];
    if (!id || typeof id !== 'string') {
      id = randomBytes(8).toString('hex');
    }
    (req as Request & { requestId?: string }).requestId = id;
    res.setHeader('X-Request-Id', id);
    next();
  };
}

/** Build a gRPC Metadata object containing the correlation id. */
export function metadataWithRequestId(id?: string): Metadata {
  const meta = new Metadata();
  if (id) meta.set(REQUEST_ID_HEADER, id);
  return meta;
}

/** Pull a correlation id out of gRPC server-side metadata. */
export function requestIdFromMetadata(meta: Metadata | undefined): string | undefined {
  if (!meta) return undefined;
  const v = meta.get(REQUEST_ID_HEADER);
  return v && v.length > 0 ? String(v[0]) : undefined;
}
