import '../global.css';

import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppState, Platform } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BagToast } from '@/components/BagToast';
import { useCatalogStore } from '@/store/useCatalogStore';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const refreshCatalog = useCatalogStore((state) => state.refresh);
  const [fontsLoaded, fontError] = useFonts({
    'Lastik-Regular': require('../assets/fonts/Lastik-Regular.otf'),
    'Geist-Regular': require('../assets/fonts/Geist-Regular.ttf'),
    'Geist-Medium': require('../assets/fonts/Geist-Medium.ttf'),
    'Geist-SemiBold': require('../assets/fonts/Geist-SemiBold.ttf'),
    'Geist-Bold': require('../assets/fonts/Geist-Bold.ttf'),
    'Geist-ExtraBold': require('../assets/fonts/Geist-ExtraBold.ttf'),
    'Geist-Black': require('../assets/fonts/Geist-Black.ttf'),
  });
  useEffect(() => {
    void refreshCatalog();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshCatalog();
    });
    const interval = setInterval(() => {
      const visible = Platform.OS === 'web'
        ? typeof document !== 'undefined' && document.visibilityState === 'visible'
        : AppState.currentState === 'active';
      if (visible) void refreshCatalog();
    }, 20000);
    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [refreshCatalog]);
  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, width: Platform.OS === 'web' ? '100%' : undefined, maxWidth: Platform.OS === 'web' ? 430 : undefined, alignSelf: Platform.OS === 'web' ? 'center' : undefined }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#FFFFFF' },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen
            name="product/[id]"
            options={{
              headerShown: false,
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="checkout"
            options={{
              headerShown: false,
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="orders"
            options={{
              headerShown: false,
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen name="seller" options={{ headerShown: false, animation: 'slide_from_right' }} />
        </Stack>
        <BagToast />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
