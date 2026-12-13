import { create } from 'zustand';
import { PRODUCTS } from '@/data/catalog';
import { apiRequest, hydrateProduct } from '@/lib/api';
import { Product } from '@/types/store';
import { useStore } from '@/store/useStore';

interface CatalogState {
  products: Product[];
  sellerProducts: Product[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

let latestRefresh = 0;

export const useCatalogStore = create<CatalogState>((set) => ({
  products: PRODUCTS,
  sellerProducts: [],
  loading: false,
  error: null,
  refresh: async () => {
    const request = ++latestRefresh;
    set({ loading: true });
    try {
      const response = await apiRequest<{ products: Product[] }>('/products');
      if (request !== latestRefresh) return;
      const sellerProducts = response.products.map(hydrateProduct);
      const products = sellerProducts;
      useStore.getState().syncBagWithCatalog(products, true);
      set({ sellerProducts, products, loading: false, error: null });
    } catch (error) {
      if (request !== latestRefresh) return;
      useStore.getState().syncBagWithCatalog(PRODUCTS);
      set({ loading: false, error: error instanceof Error ? error.message : 'Could not load seller products.' });
    }
  },
}));
