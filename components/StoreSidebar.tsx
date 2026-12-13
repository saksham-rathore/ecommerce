import { useRouter } from 'expo-router';
import { ArrowDownUp, ArrowRight, Heart, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Text } from '@/components/AppText';
import { EditorialIcon } from '@/components/EditorialIcon';
import { CATEGORIES } from '@/data/catalog';
import { ProductCategory, ProductDepartment } from '@/types/store';

type Department = 'All' | ProductDepartment;
type Controls = {
  department: Department;
  category: ProductCategory;
  onDepartment: (value: Department) => void;
  onCategory: (value: ProductCategory) => void;
  saved: boolean;
  savedCount: number;
  onSavedToggle: () => void;
  sortLabel: string;
  onSort: () => void;
};

export function StoreSidebar({ visible, onClose, controls }: { visible: boolean; onClose: () => void; controls?: Controls }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const navigate = (path: '/(tabs)' | '/(tabs)/discover' | '/(tabs)/bag' | '/(tabs)/profile' | '/seller') => {
    onClose();
    router.push(path);
  };
  const navigation = [
    { label: 'Home', path: '/(tabs)' },
    { label: 'Discover', path: '/(tabs)/discover' },
    { label: 'Bag', path: '/(tabs)/bag' },
    { label: 'Account', path: '/(tabs)/profile' },
  ] as const;
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View className="flex-1 flex-row bg-black/35">
      <Animated.View entering={SlideInLeft.duration(250)} style={{ width: Math.min(width * 0.88, 350), paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: '#FFFFFF' }}>
        <View className="h-16 px-5 border-b border-hairline flex-row items-center justify-between"><Text className="text-base font-medium tracking-[2px] text-obsidian">SS CLOTHING</Text><AnimatedPressable onPress={onClose} accessibilityLabel="Close menu" className="w-10 h-10 items-end justify-center"><X size={21} color="#1A1A1A" strokeWidth={1.5} /></AnimatedPressable></View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 35 }}>
          <Text className="text-[10px] font-medium tracking-[2px] text-ash mt-6 mb-2">EXPLORE</Text>
          {navigation.map((item) => <AnimatedPressable key={item.label} onPress={() => navigate(item.path)} className="py-4 border-b border-hairline flex-row items-center justify-between"><Text className="text-[16px] text-obsidian">{item.label}</Text>{item.label === 'Bag' ? <EditorialIcon name="cart" size={18} /> : item.label === 'Account' ? <EditorialIcon name="account" size={18} /> : <ArrowRight size={17} color="#1A1A1A" strokeWidth={1.4} />}</AnimatedPressable>)}
          {controls && <>
            <Text className="text-[10px] font-medium tracking-[2px] text-ash mt-8 mb-2">REFINE THE EDIT</Text>
            <AnimatedPressable onPress={controls.onSavedToggle} className="py-4 border-b border-hairline flex-row items-center justify-between"><View className="flex-row items-center gap-3"><Heart size={18} color="#1A1A1A" fill={controls.saved ? '#1A1A1A' : 'transparent'} strokeWidth={1.4} /><Text className="text-sm text-obsidian">{controls.saved ? 'Show all pieces' : 'Saved pieces'}</Text></View><Text className="text-xs text-ash">{controls.savedCount}</Text></AnimatedPressable>
            <AnimatedPressable onPress={controls.onSort} className="py-4 border-b border-hairline flex-row items-center justify-between"><View className="flex-row items-center gap-3"><ArrowDownUp size={18} color="#1A1A1A" strokeWidth={1.4} /><Text className="text-sm text-obsidian">Sort by</Text></View><Text className="text-xs text-ash">{controls.sortLabel}</Text></AnimatedPressable>
            <Text className="text-[10px] font-medium tracking-[1.5px] text-ash mt-6 mb-3">SHOP FOR</Text>
            <View className="flex-row flex-wrap gap-2">{(['All', 'Girls', 'Women', 'Men', 'Boys', 'Kids'] as Department[]).map((value) => <AnimatedPressable key={value} onPress={() => controls.onDepartment(value)} className={`px-3 py-2 border ${controls.department === value ? 'border-obsidian' : 'border-hairline'}`}><Text className="text-xs text-obsidian">{value}</Text></AnimatedPressable>)}</View>
            <Text className="text-[10px] font-medium tracking-[1.5px] text-ash mt-6 mb-3">CATEGORY</Text>
            <View className="flex-row flex-wrap gap-2">{CATEGORIES.map((value) => <AnimatedPressable key={value} onPress={() => controls.onCategory(value)} className={`px-3 py-2 border ${controls.category === value ? 'border-obsidian' : 'border-hairline'}`}><Text className="text-xs text-obsidian">{value}</Text></AnimatedPressable>)}</View>
            <AnimatedPressable onPress={onClose} className="bg-obsidian h-12 mt-7 items-center justify-center"><Text className="text-sm font-medium text-white">Show results</Text></AnimatedPressable>
          </>}
          <AnimatedPressable onPress={() => navigate('/seller')} className="py-5 mt-7 border-t border-hairline flex-row items-center justify-between"><Text className="text-xs text-ash">Seller studio</Text><ArrowRight size={15} color="#777777" /></AnimatedPressable>
        </ScrollView>
      </Animated.View>
      <Pressable onPress={onClose} accessibilityLabel="Close sidebar" className="flex-1" />
    </View>
  </Modal>;
}
