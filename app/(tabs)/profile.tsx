import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowRight, Heart, Package, Store } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { EditorialIcon } from '@/components/EditorialIcon';
import { StoreSidebar } from '@/components/StoreSidebar';
import { StoreFooter } from '@/components/StoreFooter';
import { Text, TextInput } from '@/components/AppText';
import { apiRequest } from '@/lib/api';
import { useCatalogStore } from '@/store/useCatalogStore';
import { useStore } from '@/store/useStore';

export default function ProfileScreen() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const wishlist = useStore((state) => state.wishlist);
  const customer = useStore((state) => state.customer);
  const setCustomer = useStore((state) => state.setCustomer);
  const clearCustomer = useStore((state) => state.clearCustomer);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loginError, setLoginError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const signIn = async () => {
    if (signingIn) return;
    const cleanName = name.trim();
    const digits = phone.replace(/\D/g, '');
    const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
    if (cleanName.length < 2 || cleanName.length > 80) { setLoginError('Enter your name (2 to 80 characters).'); return; }
    if (!/^91[6-9]\d{9}$/.test(cleanPhone)) { setLoginError('Enter a valid 10-digit mobile number.'); return; }
    setSigningIn(true);
    setLoginError('');
    try {
      await apiRequest('/customer/check-in', { method: 'POST', data: { name: cleanName, phone: cleanPhone } });
      setCustomer({ name: cleanName, phone: cleanPhone });
    } catch (cause) {
      setLoginError(cause instanceof Error ? cause.message : 'Could not sign in. Try again.');
    } finally {
      setSigningIn(false);
    }
  };
  const products = useCatalogStore((state) => state.products);
  const saved = products.filter((product) => wishlist.includes(product.id));
  return <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top + 8 }}>
    <AnimatedPressable onPress={() => setMenuOpen(true)} accessibilityLabel="Open menu" className="w-11 h-11 ml-5 justify-center"><EditorialIcon name="menu" size={21} /></AnimatedPressable>
    <ScrollView showsVerticalScrollIndicator={false}>
      <View className="px-5 pt-4 pb-7"><Text className="text-[10px] tracking-[2.5px] font-bold text-terracotta">YOUR SPACE</Text><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 38, lineHeight: 44, color: '#1A1A1A', marginTop: 6 }}>A wardrobe, your way.</Text><Text className="text-sm text-charcoal mt-3 leading-6">Keep the pieces you love close. Your next favourite is only a tap away.</Text></View>
      <View className="mx-5 mb-7 border border-hairline bg-surface p-5">
        <Text className="text-[10px] font-bold tracking-[2px] text-terracotta">CUSTOMER ACCOUNT</Text>
        {customer ? <>
          <Text className="text-lg font-semibold text-obsidian mt-3">Hello, {customer.name}</Text>
          <Text className="text-xs text-ash mt-1">+{customer.phone}</Text>
          <AnimatedPressable onPress={clearCustomer} className="mt-4 self-start"><Text className="text-xs font-bold text-terracotta">Sign out</Text></AnimatedPressable>
        </> : <>
          <Text className="text-sm text-charcoal leading-5 mt-3">Sign in with your name and mobile number. No password needed. We’ll share these details with the seller.</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Your name" autoComplete="name" className="mt-4 border border-hairline bg-white px-4 py-3 text-obsidian" accessibilityLabel="Customer name" />
          <TextInput value={phone} onChangeText={setPhone} placeholder="Mobile number" keyboardType="phone-pad" autoComplete="tel" className="mt-3 border border-hairline bg-white px-4 py-3 text-obsidian" accessibilityLabel="Customer mobile number" />
          {!!loginError && <Text className="text-xs text-terracotta mt-3">{loginError}</Text>}
          <AnimatedPressable onPress={() => void signIn()} disabled={signingIn} className="mt-4 bg-obsidian px-5 py-4 items-center"><Text className="text-sm font-bold text-white">{signingIn ? 'Signing in…' : 'Continue'}</Text></AnimatedPressable>
        </>}
      </View>
      <View className="bg-obsidian px-5 py-6 flex-row items-end justify-between"><View><Text className="text-[10px] tracking-[2px] font-bold text-white/70">YOUR EDIT</Text><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 29, color: '#FFFFFF', marginTop: 6 }}>{wishlist.length} saved {wishlist.length === 1 ? 'piece' : 'pieces'}</Text></View><Heart size={27} color="#FFFFFF" strokeWidth={1.4} /></View>
      <View className="px-5 pt-9"><View className="flex-row items-end justify-between mb-4"><View><Text className="text-[10px] tracking-[2px] font-bold text-terracotta">THE SHORTLIST</Text><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 26, color: '#1A1A1A', marginTop: 3 }}>Saved for later</Text></View><AnimatedPressable onPress={() => router.push('/(tabs)/discover')} className="flex-row items-center gap-1 pb-1"><Text className="text-xs font-bold text-obsidian">Explore</Text><ArrowRight size={14} color="#1A1A1A" /></AnimatedPressable></View>
        {saved.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{saved.map((product) => <AnimatedPressable key={product.id} onPress={() => router.push(`/product/${product.id}`)} style={{ width: 138 }}><Image source={{ uri: product.images[0] }} style={{ width: 138, height: 168, backgroundColor: '#F5F5F5' }} contentFit="cover" /><Text className="text-xs font-semibold text-obsidian mt-2" numberOfLines={1}>{product.name}</Text></AnimatedPressable>)}</ScrollView> : <View className="border-t border-hairline py-6"><Text className="text-sm text-ash leading-6">No saved pieces yet. Tap the heart beside a product to keep it here.</Text></View>}
      </View>
      <View className="px-5 mt-10"><Text className="text-[10px] tracking-[2px] font-bold text-terracotta mb-3">MORE FROM THE STORE</Text>
        <AnimatedPressable onPress={() => router.push('/orders')} className="py-5 border-t border-hairline flex-row items-center gap-4"><Package size={20} color="#1A1A1A" strokeWidth={1.5} /><View className="flex-1"><Text className="text-sm font-semibold text-obsidian">Order history</Text><Text className="text-xs text-ash mt-1">Local order records</Text></View><ArrowRight size={17} color="#1A1A1A" /></AnimatedPressable>
        <AnimatedPressable onPress={() => router.push('/seller')} className="py-5 border-y border-hairline flex-row items-center gap-4"><Store size={20} color="#1A1A1A" strokeWidth={1.5} /><View className="flex-1"><Text className="text-sm font-semibold text-obsidian">Seller studio</Text><Text className="text-xs text-ash mt-1">Manage your collection</Text></View><ArrowRight size={17} color="#1A1A1A" /></AnimatedPressable>
      </View>
      <View className="px-5 mt-12 mb-10"><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 27, lineHeight: 32, color: '#1A1A1A' }}>Good style is personal.</Text><Text className="text-xs text-ash leading-5 mt-3">Orders placed through WhatsApp are confirmed directly with the seller.</Text></View>
      <StoreFooter />
    </ScrollView>
    <StoreSidebar visible={menuOpen} onClose={() => setMenuOpen(false)} />
  </View>;
}
