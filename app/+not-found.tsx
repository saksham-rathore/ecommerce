import { Link, Stack } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/AppText';
import { StoreFooter } from '@/components/StoreFooter';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found' }} />
      <View className="flex-1 bg-canvas">
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-xl font-black text-obsidian">Page not found</Text>
          <Text className="text-xs text-ash mt-1.5 text-center">
            We could not find that page.
          </Text>
          <Link href="/(tabs)" className="mt-5 bg-obsidian px-6 py-3 rounded-full">
            <Text className="text-xs font-bold uppercase tracking-wider text-white">
              Back to shop
            </Text>
          </Link>
        </View>
        <StoreFooter />
      </View>
    </>
  );
}
