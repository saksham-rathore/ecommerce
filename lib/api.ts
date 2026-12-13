import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { Product } from '@/types/store';
import { resolveApiBase } from '@/utils/apiBase';

const metroHost = Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost;
export const API_BASE = resolveApiBase({
  platform: Platform.OS,
  configured: process.env.EXPO_PUBLIC_API_URL,
  browserHostname: Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hostname : undefined,
  browserOrigin: Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined,
  metroHost,
});

export function resolveImage(path: string) {
  return path.startsWith('/uploads/') ? API_BASE + path : path;
}

export async function apiRequest<T>(path: string, options: { method?: string; token?: string; data?: unknown } = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(API_BASE + path, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.data === undefined ? undefined : JSON.stringify(options.data),
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Server error ${response.status}`);
    return result as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('The server did not respond. Check the API connection.');
    if (error instanceof Error && /Failed to fetch|Network request failed|Load failed/i.test(error.message)) {
      throw new Error('Could not reach the store server. Check the connection and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function hydrateProduct(product: Product): Product {
  return { ...product, images: product.images.map(resolveImage) };
}