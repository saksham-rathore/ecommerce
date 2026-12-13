import type { Product } from '../types/store';

export function imageIndexForColor(product: Pick<Product, 'colors' | 'images'>, colorName: string) {
  const colorIndex = product.colors.findIndex((color) => color.name === colorName);
  return Math.min(Math.max(colorIndex, 0), product.images.length - 1);
}

export function imageForColor(product: Pick<Product, 'colors' | 'images'>, colorName: string) {
  return product.images[imageIndexForColor(product, colorName)];
}

export function colorForImageIndex(product: Pick<Product, 'colors' | 'images'>, imageIndex: number) {
  return product.images.length >= product.colors.length
    ? product.colors[imageIndex]?.name
    : undefined;
}
