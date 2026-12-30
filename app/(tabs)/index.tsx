import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, RefreshControl, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, FadeInDown, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Text, TextInput } from '@/components/AppText';
import { EditorialIcon } from '@/components/EditorialIcon';
import { ProductCard } from '@/components/ProductCard';
import { StoreSidebar } from '@/components/StoreSidebar';
import { StoreFooter } from '@/components/StoreFooter';
import { EDITORIAL_COLLECTIONS } from '@/data/catalog';
import { useCatalogStore } from '@/store/useCatalogStore';
import { useStore } from '@/store/useStore';
import { ProductDepartment } from '@/types/store';

const face = Platform.OS === 'web' ? 'Editorial-Regular' : 'Geist-Regular';
const faceMedium = Platform.OS === 'web' ? 'Editorial-Medium' : 'Geist-Medium';
const departments: { label: string; value: ProductDepartment; image: string }[] = [
  { label: 'Women', value: 'Women', image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=700&q=85' },
  { label: 'Men', value: 'Men', image: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=700&q=85' },
  { label: 'Girls', value: 'Girls', image: 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=700&q=85' },
  { label: 'Kids', value: 'Kids', image: 'https://images.unsplash.com/photo-1503919005314-30d93d07d823?auto=format&fit=crop&w=700&q=85' },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: viewportHeight } = useWindowDimensions();
  const heroHeight = Math.max(470, Math.min(viewportHeight * 0.7, 660));
  const products = useCatalogStore((state) => state.products);
  const catalogError = useCatalogStore((state) => state.error);
  const refreshCatalog = useCatalogStore((state) => state.refresh);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const refreshFromPull = async () => {
    setPullRefreshing(true);
    try { await refreshCatalog(); }
    finally { setPullRefreshing(false); }
  };
  const wishlist = useStore((state) => state.wishlist);
  const toggleWishlist = useStore((state) => state.toggleWishlist);
  const [menuOpen, setMenuOpen] = useState(false);
  const [homeSearch, setHomeSearch] = useState('');
  const submitSearch = () => router.push({ pathname: '/(tabs)/discover', params: { search: homeSearch.trim() } });
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => { scrollY.value = event.contentOffset.y; });
  const imageMotion = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(scrollY.value, [0, 500], [0, 62], Extrapolation.CLAMP) }, { scale: 1.1 }],
  }));
  useEffect(() => {
    AsyncStorage.getItem('ss-onboarding-complete').then((value) => {
      if (!value) router.push('/onboarding');
    }).catch(() => {});
  }, [router]);
  const selection = useMemo(() => products.filter((product) => product.featured).slice(0, 4), [products]);
  const rows = [selection.slice(0, 2), selection.slice(2, 4)];
  const go = (path: '/(tabs)/discover' | '/(tabs)/bag' | '/(tabs)/profile' | '/seller', department?: ProductDepartment) => {
    setMenuOpen(false);
    if (department) router.push({ pathname: '/(tabs)/discover', params: { department } });
    else router.push(path);
  };
  return <View className="flex-1 bg-white">
    <View style={{ paddingTop: insets.top + 7 }} className="bg-white border-b border-[#E6E6E6]">
      <View className="h-12 px-4 flex-row items-center justify-between">
        <AnimatedPressable onPress={() => setMenuOpen(true)} accessibilityLabel="Open menu" className="w-11 h-11 justify-center"><EditorialIcon name="menu" size={21} /></AnimatedPressable>
        <Text style={{ fontFamily: faceMedium, fontSize: 22, letterSpacing: 1.2, color: '#1A1A1A' }}>SS</Text>
        <AnimatedPressable onPress={() => go('/(tabs)/profile')} accessibilityLabel="Account" className="w-11 h-11 items-end justify-center"><EditorialIcon name="account" size={21} /></AnimatedPressable>
      </View>
      <View className="mx-3 mb-3 h-11 rounded-full border border-[#AFAFAF] px-5 flex-row items-center justify-between">
        <TextInput value={homeSearch} onChangeText={setHomeSearch} onSubmitEditing={submitSearch} returnKeyType="search" autoCorrect={false} placeholder="Search the collection" placeholderTextColor="#666666" accessibilityLabel="Search the collection" style={{ fontFamily: face, fontSize: 12, color: '#1A1A1A', flex: 1 }} />
        <AnimatedPressable onPress={submitSearch} accessibilityLabel="Show search results" className="w-9 h-9 items-end justify-center"><EditorialIcon name="search" size={17} /></AnimatedPressable>
      </View>
    </View>
    {catalogError && <AnimatedPressable onPress={() => void refreshCatalog()} className="px-5 py-3 border-b border-hairline bg-white"><Text className="text-xs text-obsidian underline">Live products unavailable. Tap to retry.</Text></AnimatedPressable>}
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} decelerationRate="normal" refreshControl={<RefreshControl refreshing={pullRefreshing} onRefresh={() => void refreshFromPull()} />}>
      <View style={{ height: heroHeight, overflow: 'hidden', backgroundColor: '#D7D2CC' }}>
        <Animated.View style={[{ width: '100%', height: '100%' }, imageMotion]}><Image source={{ uri: EDITORIAL_COLLECTIONS[0].image }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={300} /></Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 230, backgroundColor: 'rgba(16,16,16,0.4)' }} />
        <View className="absolute bottom-9 left-5 right-5 items-center">
          <Text style={{ fontFamily: faceMedium, fontSize: 11, letterSpacing: 1.2, color: '#FFFFFF' }}>THE NEW EDIT</Text>
          <Text style={{ fontFamily: face, fontSize: 29, lineHeight: 36, color: '#FFFFFF', textAlign: 'center', marginTop: 11 }}>A Season of Possibility</Text>
          <View className="flex-row gap-7 mt-5"><AnimatedPressable onPress={() => go('/(tabs)/discover', 'Women')} className="border-b border-white pb-1"><Text style={{ fontFamily: face, fontSize: 13, color: '#FFFFFF' }}>Shop Women</Text></AnimatedPressable><AnimatedPressable onPress={() => go('/(tabs)/discover', 'Men')} className="border-b border-white pb-1"><Text style={{ fontFamily: face, fontSize: 13, color: '#FFFFFF' }}>Shop Men</Text></AnimatedPressable></View>
        </View>
      </View>
      <Animated.View entering={FadeInDown.duration(500)} className="px-6 pt-12 pb-10 items-center bg-[#F8F5EF]">
        <View className="w-full flex-row items-center gap-3"><View className="flex-1 h-px bg-[#C9AB78]" /><Text style={{ color: '#A9834D', fontSize: 18 }}>✦</Text><View className="flex-1 h-px bg-[#C9AB78]" /></View>
        <Text style={{ fontFamily: faceMedium, fontSize: 10, letterSpacing: 1.7, color: '#9B7544', marginTop: 25 }}>THE COLLECTION</Text>
        <Text style={{ fontFamily: face, fontSize: 23, lineHeight: 31, color: '#1A1A1A', textAlign: 'center', marginTop: 8 }}>Discover Pieces for Every Day</Text>
        <Text style={{ fontFamily: face, fontSize: 12, lineHeight: 19, color: '#555555', textAlign: 'center', marginTop: 12 }}>Thoughtful dressing for women, men and little ones.</Text>
      </Animated.View>
      <View className="px-5 pt-7 pb-5 flex-row justify-between items-end"><Text style={{ fontFamily: faceMedium, fontSize: 20, color: '#1A1A1A' }}>Explore the edit</Text><AnimatedPressable onPress={() => go('/(tabs)/discover')} className="border-b border-black pb-1"><Text style={{ fontFamily: face, fontSize: 12, color: '#1A1A1A' }}>View all</Text></AnimatedPressable></View>
      <View className="px-5 flex-row flex-wrap justify-between">{departments.map((item) => <AnimatedPressable key={item.label} onPress={() => go('/(tabs)/discover', item.value)} style={{ width: '48%', marginBottom: 24 }}><Image source={{ uri: item.image }} style={{ width: '100%', aspectRatio: 0.82, backgroundColor: '#ECECEC' }} contentFit="cover" transition={250} /><View className="flex-row items-center justify-between pt-3"><Text style={{ fontFamily: face, fontSize: 14, color: '#1A1A1A' }}>{item.label}</Text><ArrowRight size={15} color="#1A1A1A" /></View></AnimatedPressable>)}</View>
      <View className="px-5 pt-3 pb-5"><Text style={{ fontFamily: faceMedium, fontSize: 20, color: '#1A1A1A' }}>Selected for you</Text></View>
      <View className="px-5 gap-7">{rows.map((row, index) => row.length > 0 && <View key={index} className="flex-row gap-3.5">{row.map((product, column) => <ProductCard key={product.id} product={product} index={index * 2 + column} minimal isWishlisted={wishlist.includes(product.id)} onPress={() => router.push(`/product/${product.id}`)} onToggleWishlist={() => toggleWishlist(product.id)} />)}</View>)}</View>
      <StoreFooter />
    </Animated.ScrollView>
    <StoreSidebar visible={menuOpen} onClose={() => setMenuOpen(false)} />
  </View>;
}
