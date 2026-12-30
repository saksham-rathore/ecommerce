import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_ADDRESSES, PROMO_CODES } from '@/data/catalog';
import { formatCurrency } from '@/utils/format';
import { priceForSize } from '@/utils/pricing';
import { imageForColor } from '@/utils/productVariants';
import { STANDARD_DELIVERY_DAYS, STANDARD_SHIPPING_FEE } from '@/utils/bagTotals';
import {
  BagItem,
  OrderRecord,
  Product,
  ProductColor,
  PromoCode,
  ShippingAddress,
} from '@/types/store';

export { calculateBagTotals, STANDARD_SHIPPING_FEE, STANDARD_DELIVERY_DAYS, TAX_RATE } from '@/utils/bagTotals';

interface StoreState {
  customer: { name: string; phone: string } | null;
  bag: BagItem[];
  wishlist: string[];
  recentlyViewed: string[];
  appliedPromo: PromoCode | null;
  addresses: ShippingAddress[];
  selectedAddressId: string;
  orders: OrderRecord[];
  setCustomer: (customer: { name: string; phone: string }) => void;
  clearCustomer: () => void;

  addToBag: (product: Product, size: string, color: ProductColor, quantity?: number) => void;
  syncBagWithCatalog: (products: Product[], removeMissing?: boolean) => void;
  removeFromBag: (key: string) => void;
  updateQuantity: (key: string, delta: number) => void;
  clearBag: () => void;

  toggleWishlist: (productId: string) => void;
  recordView: (productId: string) => void;

  applyPromoCode: (rawCode: string) => { ok: boolean; message: string };
  removePromoCode: () => void;

  selectAddress: (id: string) => void;
  addAddress: (address: Omit<ShippingAddress, 'id'>) => ShippingAddress;

}

// Drop a minimum-spend promo when the bag no longer qualifies.
const keepPromoIfEligible = (bag: BagItem[], promo: PromoCode | null): PromoCode | null => {
  if (!promo?.minSubtotal) return promo;
  const subtotal = bag.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return subtotal >= promo.minSubtotal ? promo : null;
};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      customer: null,
      bag: [],
      wishlist: [],
      recentlyViewed: [],
      appliedPromo: null,
      addresses: DEFAULT_ADDRESSES,
      selectedAddressId: '',
      orders: [],
      setCustomer: (customer) => set({ customer }),
      clearCustomer: () => set({ customer: null }),

      addToBag: (product, size, color, quantity = 1) => {
        if (!product.sizes.includes(size) || !product.colors.some((item) => item.name === color.name && item.hex === color.hex) || !Number.isInteger(quantity) || quantity < 1) return;
        const key = `${product.id}__${size}__${color.name}`;
        set((state) => {
          const existing = state.bag.find((item) => item.key === key);
          if (existing) {
            return {
              bag: state.bag.map((item) =>
                item.key === key ? { ...item, image: imageForColor(product, color.name), price: priceForSize(product, size), deliveryCharge: product.deliveryCharge ?? STANDARD_SHIPPING_FEE, deliveryDays: product.deliveryDays ?? STANDARD_DELIVERY_DAYS, returnEligible: product.returnEligible !== false, quantity: Math.min(10, item.quantity + quantity) } : item
              ),
            };
          }
          const newItem: BagItem = {
            key,
            productId: product.id,
            name: product.name,
            subtitle: product.subtitle,
            price: priceForSize(product, size),
            deliveryCharge: product.deliveryCharge ?? STANDARD_SHIPPING_FEE,
            deliveryDays: product.deliveryDays ?? STANDARD_DELIVERY_DAYS,
            returnEligible: product.returnEligible !== false,
            image: imageForColor(product, color.name),
            size,
            color,
            quantity: Math.min(10, quantity),
          };
          return { bag: [newItem, ...state.bag] };
        });
      },

      syncBagWithCatalog: (products, removeMissing = false) => set((state) => {
        const byId = new Map(products.map((product) => [product.id, product]));
        const bag = state.bag.flatMap((item) => {
          const product = byId.get(item.productId);
          if (!product) return removeMissing ? [] : [item];
          if (!product.sizes.includes(item.size)) return [];
          const color = product.colors.find((option) => option.name === item.color.name);
          if (!color) return [];
          return [{ ...item, name: product.name, subtitle: product.subtitle, image: imageForColor(product, color.name), color, price: priceForSize(product, item.size), deliveryCharge: product.deliveryCharge ?? STANDARD_SHIPPING_FEE, deliveryDays: product.deliveryDays ?? STANDARD_DELIVERY_DAYS, returnEligible: product.returnEligible !== false, quantity: Math.min(10, Math.max(1, item.quantity)) }];
        });
        return { bag, appliedPromo: keepPromoIfEligible(bag, state.appliedPromo) };
      }),

      removeFromBag: (key) => {
        set((state) => {
          const updated = state.bag.filter((item) => item.key !== key);
          return { bag: updated, appliedPromo: keepPromoIfEligible(updated, state.appliedPromo) };
        });
      },

      updateQuantity: (key, delta) => {
        set((state) => {
          const updated = state.bag
            .map((item) =>
              item.key === key ? { ...item, quantity: Math.min(10, item.quantity + delta) } : item
            )
            .filter((item) => item.quantity > 0);
          return { bag: updated, appliedPromo: keepPromoIfEligible(updated, state.appliedPromo) };
        });
      },

      clearBag: () => set({ bag: [], appliedPromo: null }),

      toggleWishlist: (productId) => {
        set((state) => {
          const exists = state.wishlist.includes(productId);
          return {
            wishlist: exists
              ? state.wishlist.filter((id) => id !== productId)
              : [productId, ...state.wishlist],
          };
        });
      },

      recordView: (productId) => {
        set((state) => ({
          recentlyViewed: [
            productId,
            ...state.recentlyViewed.filter((id) => id !== productId),
          ].slice(0, 8),
        }));
      },

      applyPromoCode: (rawCode) => {
        const code = rawCode.trim().toUpperCase();
        if (!code) {
          return { ok: false, message: 'Enter a promo code to apply.' };
        }
        const promo = PROMO_CODES.find((p) => p.code === code);
        if (!promo) {
          return { ok: false, message: 'Invalid code. Try SS15, FIRSTEDIT, or FREESHIP.' };
        }
        const subtotal = get().bag.reduce((sum, item) => sum + item.price * item.quantity, 0);
        if (promo.minSubtotal && subtotal < promo.minSubtotal) {
          return {
            ok: false,
            message: `Requires a minimum subtotal of ${formatCurrency(promo.minSubtotal)}.`,
          };
        }
        set({ appliedPromo: promo });
        return { ok: true, message: `${promo.code} applied — ${promo.description}!` };
      },

      removePromoCode: () => set({ appliedPromo: null }),


      selectAddress: (id) => set({ selectedAddressId: id }),

      addAddress: (addressInput) => {
        const newAddr: ShippingAddress = {
          ...addressInput,
          id: `addr-${Date.now()}`,
        };
        set((state) => ({
          addresses: [newAddr, ...state.addresses],
          selectedAddressId: newAddr.id,
        }));
        return newAddr;
      },

    }),
    {
      name: 'ss-girls-collections-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
