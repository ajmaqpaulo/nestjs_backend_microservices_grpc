import { join } from 'node:path';
import { GrpcOptions, Transport } from '@nestjs/microservices';

/**
 * Builds the @nestjs/microservices GrpcOptions for a service.
 * The proto/ folder is at the monorepo root so every app loads the SAME
 * .proto file by walking up from its cwd — no copy/paste of contracts.
 */
export function buildGrpcOptions(packageName: string, protoFile: string, url: string): GrpcOptions {
  return {
    transport: Transport.GRPC,
    options: {
      package: packageName,
      protoPath: join(process.cwd(), 'proto', protoFile),
      url,
      loader: {
        keepCase: false,
        longs: Number,
        enums: String,
        defaults: true,
        oneofs: true,
      },
    },
  };
}
