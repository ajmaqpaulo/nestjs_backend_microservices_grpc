/**
 * Per-socket bounded buffer. The gateway-side backpressure guard: if the
 * gRPC stream emits faster than the WS client consumes, we drop oldest
 * frames rather than blocking the rxjs chain (which would back up across
 * every other subscriber).
 */
export class BoundedBuffer<T> {
  private readonly queue: T[] = [];
  public dropped = 0;

  constructor(private readonly capacity: number) {}

  push(item: T): void {
    if (this.queue.length >= this.capacity) {
      this.queue.shift();
      this.dropped += 1;
    }
    this.queue.push(item);
  }

  drain(): T[] {
    const out = this.queue.slice();
    this.queue.length = 0;
    return out;
  }
}
