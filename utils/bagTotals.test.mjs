import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateBagTotals } from './bagTotals.ts';

const item = (price, quantity = 1, deliveryCharge = 30) => ({ price, quantity, deliveryCharge, deliveryDays: 7 });

test('charges ₹30 for each product unit and estimates delivery within 7 days', () => {
  const bag = [item(200, 2), item(500)];
  const totals = calculateBagTotals(bag, null);
  assert.equal(totals.subtotal, 900);
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.shippingFee, 90);
  assert.equal(totals.total, 990);
  assert.equal(totals.deliveryDays, 7);
});

test('delivery is still charged above the old threshold, unless a shipping promo applies', () => {
  const bag = [item(1000), item(999)];
  assert.equal(calculateBagTotals(bag, null).shippingFee, 60);
  assert.equal(calculateBagTotals([item(400)], { type: 'shipping', value: 0 }).shippingFee, 0);
  assert.equal(calculateBagTotals([], null).shippingFee, 0);
});
