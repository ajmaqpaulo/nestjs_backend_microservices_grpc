import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { InsufficientStockError, InvalidInputError, ProductNotFoundError } from '@common/errors';

export interface Product {
  id: string;
  sku: string;
  name: string;
  price: number;
  stockQty: number;
}

@Injectable()
export class ProductsService {
  private readonly products = new Map<string, Product>();

  constructor() {
    const seeds: Omit<Product, 'id'>[] = [
      { sku: 'SKU-0001', name: 'Tornillo M5x20',           price: 8.50,   stockQty: 240 },
      { sku: 'SKU-0002', name: 'Rodamiento 6204',          price: 35.00,  stockQty: 60  },
      { sku: 'SKU-0003', name: 'Lubricante WD-40 5L',      price: 120.00, stockQty: 25  },
      { sku: 'SKU-0004', name: 'Casco de seguridad',       price: 95.00,  stockQty: 80  },
      { sku: 'SKU-0005', name: 'Cable UTP cat6 305m',      price: 480.00, stockQty: 12  },
      { sku: 'SKU-0006', name: 'Carro de transporte',      price: 850.00, stockQty: 8   },
      { sku: 'SKU-0007', name: 'Marker industrial',        price: 22.00,  stockQty: 150 },
      { sku: 'SKU-0008', name: 'Cinta aislante 19mm',      price: 14.00,  stockQty: 200 },
      { sku: 'SKU-0009', name: 'Pernos 1/2x2 grado 8',     price: 18.50,  stockQty: 320 },
      { sku: 'SKU-0010', name: 'Pintura epoxica 4L',       price: 480.00, stockQty: 16  },
    ];
    for (const s of seeds) {
      const id = `p-${randomUUID().slice(0, 8)}`;
      this.products.set(id, { id, ...s });
    }
  }

  list(limit: number): Product[] {
    return Array.from(this.products.values()).slice(0, Math.max(1, Math.min(200, limit || 50)));
  }

  get(id: string): Product {
    const p = this.products.get(id);
    if (!p) throw new ProductNotFoundError(id);
    return p;
  }

  /**
   * Adjusts stock by `delta`. Negative deltas validated against current
   * stock so we never go below zero. Returns the post-adjustment Product
   * so the caller can publish a StockUpdate with the new value.
   */
  adjustStock(id: string, delta: number, reason: string): { product: Product; oldQty: number } {
    if (delta === 0) throw new InvalidInputError('delta cannot be zero');
    if (!reason || !reason.trim()) throw new InvalidInputError('reason is required');
    const p = this.get(id);
    const oldQty = p.stockQty;
    const newQty = p.stockQty + delta;
    if (newQty < 0) throw new InsufficientStockError(id, Math.abs(delta), p.stockQty);
    p.stockQty = newQty;
    return { product: p, oldQty };
  }
}
