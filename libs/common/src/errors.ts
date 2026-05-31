import { status as GrpcStatus } from '@grpc/grpc-js';

/**
 * Domain errors with a stable `code` (string) and a matching gRPC status.
 * The gateway catches RpcException, parses the JSON details, and maps to
 * HTTP problem details with the same `code` so clients see a consistent
 * stable identifier regardless of which service threw.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  abstract readonly grpcStatus: GrpcStatus;
}

export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';
  readonly grpcStatus = GrpcStatus.UNAUTHENTICATED;
  constructor() { super('Invalid email or password.'); }
}

export class TokenExpiredError extends DomainError {
  readonly code = 'TOKEN_EXPIRED';
  readonly grpcStatus = GrpcStatus.UNAUTHENTICATED;
  constructor() { super('Token expired.'); }
}

export class TokenRevokedError extends DomainError {
  readonly code = 'TOKEN_REVOKED';
  readonly grpcStatus = GrpcStatus.UNAUTHENTICATED;
  constructor() { super('Token revoked.'); }
}

export class ProductNotFoundError extends DomainError {
  readonly code = 'PRODUCT_NOT_FOUND';
  readonly grpcStatus = GrpcStatus.NOT_FOUND;
  constructor(id: string) { super(`Product '${id}' not found.`); }
}

export class InsufficientStockError extends DomainError {
  readonly code = 'INSUFFICIENT_STOCK';
  readonly grpcStatus = GrpcStatus.FAILED_PRECONDITION;
  constructor(productId: string, requested: number, available: number) {
    super(`Insufficient stock for product '${productId}': requested ${requested}, available ${available}.`);
  }
}

export class OrderNotFoundError extends DomainError {
  readonly code = 'ORDER_NOT_FOUND';
  readonly grpcStatus = GrpcStatus.NOT_FOUND;
  constructor(id: string) { super(`Order '${id}' not found.`); }
}

export class InvalidInputError extends DomainError {
  readonly code = 'INVALID_INPUT';
  readonly grpcStatus = GrpcStatus.INVALID_ARGUMENT;
  constructor(detail: string) { super(detail); }
}

/**
 * Convert a DomainError to the shape `RpcException` expects.
 * The gateway's filter parses this back into HTTP responses.
 */
export function toRpcError(err: DomainError): { code: GrpcStatus; message: string; details: string } {
  return {
    code: err.grpcStatus,
    message: err.message,
    details: JSON.stringify({ code: err.code, message: err.message }),
  };
}
