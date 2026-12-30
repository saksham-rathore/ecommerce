import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { apiRequest } from '@/lib/api';
import { Product, ProductCategory, ProductDepartment } from '@/types/store';
import { OnboardingImages } from '@/lib/onboardingBanners';

const TOKEN_KEY = 'ss-seller-session';

export type SellerProductInput = {
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, 'All'>;
  department: ProductDepartment;
  price: number;
  baseSize: string;
  sizeStep: number;
  originalPrice: number | null;
  deliveryCharge: number;
  deliveryDays: number;
  returnEligible: boolean;
  description: string;
  fit: string;
  featured: boolean;
  details: string[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  images: string[];
};

export const sellerSession = {
  token: async () => Platform.OS === 'web'
    ? (typeof window === 'undefined' ? null : window.sessionStorage.getItem(TOKEN_KEY))
    : SecureStore.getItemAsync(TOKEN_KEY),
  save: async (token: string) => {
    if (Platform.OS === 'web') { if (typeof window !== 'undefined') window.sessionStorage.setItem(TOKEN_KEY, token); }
    else await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  clear: async () => {
    if (Platform.OS === 'web') { if (typeof window !== 'undefined') window.sessionStorage.removeItem(TOKEN_KEY); }
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

export async function registerSeller(email: string, password: string, setupKey: string) {
  return apiRequest<{ token: string; email: string }>('/seller/register', { method: 'POST', data: { email, password, setupKey } });
}
export async function loginSeller(email: string, password: string) {
  return apiRequest<{ token: string; email: string }>('/seller/login', { method: 'POST', data: { email, password } });
}
export async function uploadSellerImage(base64: string, mime: string, token: string) {
  return apiRequest<{ url: string }>('/seller/images', { method: 'POST', token, data: { base64, mime } });
}
export async function saveOnboardingImages(images: OnboardingImages, token: string) {
  return apiRequest<{ images: OnboardingImages }>('/seller/onboarding-images', { method: 'PUT', token, data: { images } });
}
export async function saveSellerProduct(input: SellerProductInput, token: string, id?: string) {
  return apiRequest<{ product: Product }>(id ? `/seller/products/${id}` : '/seller/products', { method: id ? 'PUT' : 'POST', token, data: input });
}
export async function deleteSellerProduct(id: string, token: string) {
  return apiRequest<{ ok: boolean }>(`/seller/products/${id}`, { method: 'DELETE', token });
}
