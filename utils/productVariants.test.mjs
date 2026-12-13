import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colorForImageIndex, imageForColor, imageIndexForColor } from './productVariants.ts';

test('colour selection uses its matching photo and gallery swipe updates the colour label', () => {
  const product = {
    colors: [{ name: 'Black' }, { name: 'Violet' }, { name: 'Green' }],
    images: ['black.jpg', 'violet.jpg', 'green.jpg'],
  };
  assert.equal(imageIndexForColor(product, 'Violet'), 1);
  assert.equal(imageForColor(product, 'Violet'), 'violet.jpg');
  assert.equal(colorForImageIndex(product, 2), 'Green');
});

test('legacy products with one photo retain that photo for all colours', () => {
  const product = { colors: [{ name: 'Sand' }, { name: 'Ink' }], images: ['sand.jpg'] };
  assert.equal(imageForColor(product, 'Ink'), 'sand.jpg');
  assert.equal(colorForImageIndex(product, 0), undefined);
});
