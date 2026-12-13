import { Image } from 'expo-image';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Text } from '@/components/AppText';
import type { BagItem } from '@/types/store';
import { formatCurrency } from '@/utils/format';

interface Props {
  item: BagItem;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
  onPressProduct: () => void;
}

export function SwipeableBagItem({ item, onIncrement, onDecrement, onRemove, onPressProduct }: Props) {
  return <View style={{ backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E6E6E6', paddingVertical: 18, flexDirection: 'row', alignItems: 'flex-start' }}>
    <AnimatedPressable onPress={onPressProduct} accessibilityLabel={`View ${item.name}`}>
      <Image source={{ uri: item.image }} style={{ width: 92, height: 116, backgroundColor: '#F5F5F5' }} contentFit="cover" transition={180} />
    </AnimatedPressable>
    <View style={{ flex: 1, marginLeft: 14, minWidth: 0 }}>
      <View className="flex-row items-start justify-between gap-2">
        <AnimatedPressable onPress={onPressProduct} className="flex-1"><Text numberOfLines={2} className="text-[13px] text-obsidian">{item.name}</Text></AnimatedPressable>
        <AnimatedPressable onPress={onRemove} accessibilityLabel={`Remove ${item.name}`} className="w-8 h-8 items-end justify-start"><Trash2 size={17} color="#777777" strokeWidth={1.4} /></AnimatedPressable>
      </View>
      <Text className="text-[11px] text-ash mt-1">{item.color.name} / Size {item.size}</Text>
      <Text className="text-[13px] text-obsidian mt-3">{formatCurrency(item.price * item.quantity)}</Text>
      <View className="flex-row items-center mt-3 self-start border border-hairline">
        <AnimatedPressable onPress={onDecrement} accessibilityLabel="Decrease quantity" className="w-9 h-9 items-center justify-center"><Minus size={14} color="#1A1A1A" strokeWidth={1.5} /></AnimatedPressable>
        <Text className="w-7 text-center text-xs text-obsidian">{item.quantity}</Text>
        <AnimatedPressable onPress={onIncrement} accessibilityLabel="Increase quantity" className="w-9 h-9 items-center justify-center"><Plus size={14} color="#1A1A1A" strokeWidth={1.5} /></AnimatedPressable>
      </View>
    </View>
  </View>;
}
