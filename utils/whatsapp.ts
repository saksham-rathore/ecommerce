import { BagItem, Product, ProductColor } from '@/types/store';
import { formatCurrency, formatCurrencyExact } from '@/utils/format';
import { STANDARD_DELIVERY_DAYS, STANDARD_SHIPPING_FEE } from '@/utils/bagTotals';
import { originalPriceForSize, priceForSize } from '@/utils/pricing';

export const SELLER_WHATSAPP_NUMBER = '917999331647';
const chatLink = (message: string) =>
  `https://wa.me/${SELLER_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export function productWhatsAppUrl(product: Product, size: string, color: ProductColor) {
  const itemPrice = priceForSize(product, size);
  const delivery = product.deliveryCharge ?? STANDARD_SHIPPING_FEE;
  const regularPrice = originalPriceForSize(product, size);
  const message = [
    'Hello SS Clothing, I would like to buy:',
    `Product: ${product.name}`,
    `For: ${product.department || 'Girls'} · ${product.category}`,
    `Size: ${size}`,
    `Colour: ${color.name}`,
    `Fit: ${product.fit}`,
    `Details: ${product.description}`,
    `Price (${size}): ${formatCurrency(itemPrice)}`,
    ...(regularPrice == null ? [] : [`Regular price: ${formatCurrency(regularPrice)}`]),
    `Delivery: ${delivery === 0 ? 'Free' : formatCurrency(delivery)}`,
    `Delivery within: ${product.deliveryDays ?? STANDARD_DELIVERY_DAYS} days`,
    `Estimated total: ${formatCurrency(itemPrice + delivery)}`,
    `Product ID: ${product.id}`,
    '',
    'Please confirm availability and delivery details.',
  ].join('\n');
  return chatLink(message);
}

export function bagWhatsAppUrl(items: BagItem[], subtotal: number, shipping: number, total: number) {
  const lines = items.map((item, index) =>
    `${index + 1}. ${item.name} · Size ${item.size} · ${item.color.name} · Qty ${item.quantity} · ${formatCurrency(item.price * item.quantity)} · Delivery ${shipping === 0 ? 'Free' : formatCurrency((item.deliveryCharge ?? STANDARD_SHIPPING_FEE) * item.quantity)} · ID ${item.productId}`
  );
  const deliveryDays = items.reduce((longest, item) => Math.max(longest, item.deliveryDays ?? STANDARD_DELIVERY_DAYS), 0);
  const discount = Math.max(0, subtotal + shipping - total);
  return chatLink([
    'Hello SS Clothing, I would like to order:',
    ...lines,
    `Subtotal: ${formatCurrencyExact(subtotal)}`,
    ...(discount > 0 ? [`Discount: -${formatCurrencyExact(discount)}`] : []),
    `Delivery (${items.reduce((count, item) => count + item.quantity, 0)} items): ${shipping === 0 ? 'Free' : formatCurrencyExact(shipping)}`,
    `Delivery within: ${deliveryDays} days`,
    `Estimated total: ${formatCurrencyExact(total)}`,
    '',
    'Please confirm availability and delivery details.',
  ].join('\n'));
}
