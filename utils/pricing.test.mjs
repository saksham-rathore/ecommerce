import assert from 'node:assert/strict';
import { test } from 'node:test';
import { priceForSize, sizeSurcharge } from './pricing.ts';

test('S is the base price and each size changes by ₹20', () => {
  const product = { price: 200, sizes: ['XS', 'S', 'M', 'L', 'XL'] };
  assert.deepEqual(product.sizes.map((size) => priceForSize(product, size)), [180, 200, 220, 240, 260]);
  assert.equal(sizeSurcharge(product, 'XL'), 60);
  assert.equal(priceForSize({ ...product, sizeStep: 30 }, 'M'), 230);
  assert.equal(priceForSize({ price: 700, sizes: ['ONE SIZE'] }, 'ONE SIZE'), 700);
});
