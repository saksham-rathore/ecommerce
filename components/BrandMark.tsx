import React from 'react';
import { Platform, View } from 'react-native';
import { Text } from '@/components/AppText';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return <View accessibilityLabel="SS Clothing">
    <Text style={{ fontFamily: Platform.OS === 'web' ? 'Editorial-Medium' : 'Geist-Medium', fontSize: compact ? 22 : 25, letterSpacing: 1.2, color: '#1A1A1A' }}>SS</Text>
  </View>;
}
