import type { BagItem, PromoCode } from '../types/store';

export const STANDARD_SHIPPING_FEE = 30;
export const STANDARD_DELIVERY_DAYS = 7;
export const TAX_RATE = 0;

export function calculateBagTotals(
  bag: BagItem[],
  appliedPromo: PromoCode | null
) {
  const itemCount = bag.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = bag.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let discount = 0;
  if (appliedPromo && subtotal > 0) {
    if (appliedPromo.type === 'percent') {
      discount = Math.round(subtotal * (appliedPromo.value / 100) * 100) / 100;
    } else if (appliedPromo.type === 'fixed') {
      if (!appliedPromo.minSubtotal || subtotal >= appliedPromo.minSubtotal) {
        discount = Math.min(subtotal, appliedPromo.value);
      }
    }
  }

  const shippingFee = subtotal === 0 || appliedPromo?.type === 'shipping'
    ? 0
    : bag.reduce((sum, item) => sum + (item.deliveryCharge ?? STANDARD_SHIPPING_FEE) * item.quantity, 0);
  const deliveryDays = bag.reduce((longest, item) => Math.max(longest, item.deliveryDays ?? STANDARD_DELIVERY_DAYS), 0);

  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round(taxable * TAX_RATE * 100) / 100;
  const total = Math.max(0, Math.round((taxable + shippingFee + tax) * 100) / 100);
  return {
    itemCount,
    subtotal,
    discount,
    shippingFee,
    deliveryDays,
    tax,
    total,
  };
}
