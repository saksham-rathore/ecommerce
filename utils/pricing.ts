import type { Product } from '@/types/store';

export function baseSizeForProduct(product: Pick<Product, 'sizes' | 'baseSize'>): string {
  return product.baseSize && product.sizes.includes(product.baseSize)
    ? product.baseSize
    : product.sizes.includes('S') ? 'S' : product.sizes[0];
}

// The listed price belongs to the base size. Every size step changes it by
// the seller's chosen amount (₹20 by default), including sizes below S.
export function sizeSurcharge(product: Product, size: string): number {
  const index = product.sizes.indexOf(size);
  if (index < 0) return 0;
  return surchargeForSizeIndex(index, product.sizes.indexOf(baseSizeForProduct(product)), product.sizeStep ?? 20);
}

export function surchargeForSizeIndex(index: number, baseIndex = 0, step = 20): number {
  return (index - baseIndex) * step;
}

export function priceForSize(product: Product, size: string): number {
  return Math.round((product.price + sizeSurcharge(product, size)) * 100) / 100;
}

export function originalPriceForSize(product: Product, size: string): number | null {
  return product.originalPrice == null ? null : Math.round((product.originalPrice + sizeSurcharge(product, size)) * 100) / 100;
}
