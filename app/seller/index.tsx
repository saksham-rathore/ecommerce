import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, ImagePlus, LogOut, Plus, Search, ShieldCheck, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { BrandMark } from '@/components/BrandMark';
import { StoreFooter } from '@/components/StoreFooter';
import { apiRequest } from '@/lib/api';
import { deleteSellerProduct, loginSeller, registerSeller, sellerSession } from '@/lib/seller';
import { useCatalogStore } from '@/store/useCatalogStore';
import { formatCurrency } from '@/utils/format';

type CustomerCheckIn = { id: string; name: string; phone: string; at: string };

export default function SellerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const sellerProducts = useCatalogStore((s) => s.sellerProducts);
  const catalogError = useCatalogStore((s) => s.error);
  const refresh = useCatalogStore((s) => s.refresh);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [claimed, setClaimed] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupKey, setSetupKey] = useState('');
  const [error, setError] = useState('');
  const [inventorySearch, setInventorySearch] = useState('');
  const [customerCheckIns, setCustomerCheckIns] = useState<CustomerCheckIn[]>([]);
  const [customerError, setCustomerError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const status = await apiRequest<{ claimed: boolean }>('/seller/status');
      setClaimed(status.claimed);
      const token = await sellerSession.token();
      if (token) {
        try {
          const me = await apiRequest<{ email: string }>('/seller/me', { token });
          setEmail(me.email);
          setSignedIn(true);
          await refresh();
        } catch {
          await sellerSession.clear();
          setSignedIn(false);
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reach the seller server.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!signedIn) { setCustomerCheckIns([]); return; }
    let active = true;
    const loadCustomers = async () => {
      try {
        const token = await sellerSession.token();
        if (!token) return;
        const result = await apiRequest<{ customers: CustomerCheckIn[] }>('/seller/customer-check-ins', { token });
        if (active) { setCustomerCheckIns(result.customers); setCustomerError(''); }
      } catch {
        if (active) setCustomerError('Could not load customer sign-ins.');
      }
    };
    void loadCustomers();
    const interval = setInterval(() => { void loadCustomers(); }, 20000);
    return () => { active = false; clearInterval(interval); };
  }, [signedIn]);
  const searchTerm = inventorySearch.trim().toLocaleLowerCase();
  const filteredProducts = sellerProducts.filter((product) =>
    [product.name, product.subtitle, product.department, product.category]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase()
      .includes(searchTerm)
  );

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const result = claimed
        ? await loginSeller(email, password)
        : await registerSeller(email, password, setupKey);
      await sellerSession.save(result.token);
      setEmail(result.email);
      setPassword('');
      setSetupKey('');
      setClaimed(true);
      setSignedIn(true);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };
  const signOut = async () => {
    await sellerSession.clear();
    setSignedIn(false);
  };
  const remove = (id: string, name: string) => {
    const performRemove = async () => {
        try {
          const token = await sellerSession.token();
          if (!token) throw new Error('Sign in again.');
          await deleteSellerProduct(id, token);
          await refresh();
        } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not remove product.'); }
    };
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Remove ${name} from the buyer catalog?`)) void performRemove();
    } else {
      Alert.alert('Remove product?', `${name} will disappear from the buyer catalog.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: performRemove },
      ]);
    }
  };

  return <View style={{ paddingTop: insets.top + 8 }} className="flex-1 bg-canvas">
    <View className="px-5 py-3 border-b border-hairline flex-row items-center justify-between">
      <AnimatedPressable onPress={() => router.back()} accessibilityLabel="Back"><ArrowLeft size={21} color="#1A1A1A" /></AnimatedPressable>
      <BrandMark compact />
      <View style={{ width: 21 }} />
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 0 }}>
      <Text className="text-[10px] font-bold tracking-[2.5px] text-terracotta">SELLER ACCESS</Text>
      <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 38, lineHeight: 44, color: '#1A1A1A', marginTop: 6 }}>The studio.</Text>
      {loading ? <Text className="mt-8 text-ash">Checking seller access…</Text> : signedIn ? <>
        <View className="flex-row items-center justify-between border-b border-hairline py-4">
          <View className="flex-row items-center gap-2"><ShieldCheck size={18} color="#9B7544" /><Text className="text-xs text-charcoal">{email}</Text></View>
          <AnimatedPressable onPress={signOut} className="flex-row items-center gap-1"><LogOut size={15} color="#9B7544" /><Text className="text-xs text-terracotta">Sign out</Text></AnimatedPressable>
        </View>
        <View className="mt-7 bg-obsidian px-5 py-6 flex-row">
          <View className="flex-1"><Text className="text-[10px] tracking-[1.5px] font-bold text-white/70">LIVE LISTINGS</Text><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 32, color: '#FFFFFF', marginTop: 4 }}>{sellerProducts.length}</Text></View>
          <View className="flex-1 border-l border-white/30 pl-5"><Text className="text-[10px] tracking-[1.5px] font-bold text-white/70">FEATURED</Text><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 32, color: '#FFFFFF', marginTop: 4 }}>{sellerProducts.filter((product) => product.featured).length}</Text></View>
        </View>
        <Text className="mt-4 text-xs text-charcoal leading-5">Manage images, sizes, colours, pricing and delivery from each listing. Buyer enquiries arrive at the store WhatsApp number.</Text>
        <AnimatedPressable onPress={() => router.push('/seller/banners')} className="mt-5 bg-surface border border-hairline px-5 py-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3"><ImagePlus size={20} color="#9B7544" /><View><Text className="text-sm font-bold text-obsidian">Welcome banners</Text><Text className="text-xs text-ash mt-1">Edit the three opening images</Text></View></View><ArrowRight size={17} color="#1A1A1A" />
        </AnimatedPressable>
        <View className="mt-7">
          <Text className="text-[10px] tracking-[2px] text-terracotta font-bold">CUSTOMER SIGN-INS</Text>
          <Text className="mt-2 text-xs text-ash leading-5">Recent customers who entered their name and mobile number. Numbers are not verified.</Text>
          {!!customerError && <Text className="mt-3 text-xs text-terracotta">{customerError}</Text>}
          {customerCheckIns.length === 0 && !customerError && <Text className="mt-4 text-sm text-ash">No customer sign-ins yet.</Text>}
          {customerCheckIns.slice(0, 5).map((customer) => <View key={customer.id} className="border-b border-hairline py-4 flex-row items-center justify-between gap-3">
            <View className="flex-1"><Text className="text-sm font-semibold text-obsidian">{customer.name}</Text><Text className="text-xs text-ash mt-1">+{customer.phone} · {new Date(customer.at).toLocaleString()}</Text></View>
            <AnimatedPressable onPress={() => void Linking.openURL(`https://wa.me/${customer.phone}`)} accessibilityLabel={`Chat with ${customer.name} on WhatsApp`} className="border border-hairline px-3 py-2"><Text className="text-xs font-bold text-obsidian">Chat</Text></AnimatedPressable>
          </View>)}
        </View>
        <View className="mt-7 flex-row items-end justify-between">
          <View><Text className="text-[10px] tracking-[2px] text-terracotta font-bold">YOUR INVENTORY</Text><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 26, lineHeight: 32, color: '#1A1A1A' }}>{searchTerm ? `${filteredProducts.length} of ${sellerProducts.length} products` : `${sellerProducts.length} products`}</Text></View>
        </View>
        {!!catalogError && <AnimatedPressable onPress={refresh} className="mt-3 border-l-2 border-terracotta pl-3 py-1"><Text className="text-xs text-terracotta">Catalog unavailable. Tap to retry.</Text></AnimatedPressable>}
        <AnimatedPressable onPress={() => router.push('/seller/product')} className="mt-5 bg-obsidian px-5 py-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2"><Plus size={18} color="#FFFFFF" /><Text className="text-sm font-bold text-white">Add a product</Text></View><ArrowRight size={17} color="#FFFFFF" />
        </AnimatedPressable>
        <View className="mt-5 bg-surface border border-hairline px-3 flex-row items-center gap-2"><Search size={17} color="#777777" /><TextInput value={inventorySearch} onChangeText={setInventorySearch} placeholder="Search your products" autoCapitalize="none" autoCorrect={false} returnKeyType="search" className="flex-1 py-3 text-obsidian" accessibilityLabel="Search inventory" />{inventorySearch.length > 0 && <AnimatedPressable onPress={() => setInventorySearch('')} accessibilityLabel="Clear search"><X size={17} color="#777777" /></AnimatedPressable>}</View>
        {sellerProducts.length === 0 && <Text className="mt-8 text-sm text-ash leading-6">Your uploaded products will appear here and in the buyer collection.</Text>}
        <View className="mt-5">
          {filteredProducts.length === 0 && sellerProducts.length > 0 && <Text className="py-6 text-sm text-ash">No products match “{inventorySearch}”.</Text>}
          {filteredProducts.map((product) => <View key={product.id} className="flex-row gap-4 border-b border-hairline py-4">
            <Image source={{ uri: product.images[0] }} style={{ width: 72, height: 90 }} contentFit="cover" />
            <View className="flex-1 justify-between">
              <View><Text className="text-sm font-semibold text-obsidian" numberOfLines={2}>{product.name}</Text><Text className="text-xs text-ash mt-1">{product.department || 'Girls'} · {product.category} · {formatCurrency(product.price)}</Text><Text className="text-[11px] text-ash mt-1">Delivery {product.deliveryCharge ? `${formatCurrency(product.deliveryCharge)} per item` : 'free'} · within {product.deliveryDays ?? 7} days</Text></View>
              <View className="flex-row gap-6">
                <AnimatedPressable onPress={() => router.push({ pathname: '/seller/product', params: { id: product.id } })}><Text className="text-xs font-bold text-terracotta">Edit</Text></AnimatedPressable>
                <AnimatedPressable onPress={() => remove(product.id, product.name)} className="flex-row items-center gap-1"><Trash2 size={13} color="#9B7544" /><Text className="text-xs text-terracotta">Remove</Text></AnimatedPressable>
              </View>
            </View>
          </View>)}
        </View>
      </> : <>
        <Text className="mt-3 text-sm text-ash leading-6">{claimed ? 'Sign in to manage the collection.' : 'Claim the one available seller account with your store setup key.'}</Text>
        <View className="mt-7 gap-4">
          <View><Text className="text-xs font-bold text-obsidian mb-2">Email</Text><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" className="bg-surface border border-hairline px-4 py-3.5 text-obsidian" placeholder="you@example.com" /></View>
          <View><Text className="text-xs font-bold text-obsidian mb-2">Password</Text><TextInput value={password} onChangeText={setPassword} secureTextEntry className="bg-surface border border-hairline px-4 py-3.5 text-obsidian" placeholder={claimed ? 'Your password' : 'At least 12 characters'} /></View>
          {!claimed && <View><Text className="text-xs font-bold text-obsidian mb-2">One-time setup key</Text><TextInput value={setupKey} onChangeText={setSetupKey} secureTextEntry autoCapitalize="none" className="bg-surface border border-hairline px-4 py-3.5 text-obsidian" placeholder="Your store setup key" /></View>}
          <AnimatedPressable onPress={submit} disabled={busy} className="bg-obsidian px-5 py-4 items-center"><Text className="text-sm font-bold text-white">{busy ? 'Please wait…' : claimed ? 'Sign in' : 'Create seller account'}</Text></AnimatedPressable>
        </View>
      </>}
      {!!error && <View className="mt-5 border-l-2 border-terracotta pl-3"><Text className="text-xs text-terracotta">{error}</Text><AnimatedPressable onPress={load} className="mt-2"><Text className="text-xs font-bold text-obsidian">Retry connection</Text></AnimatedPressable></View>}
      <View style={{ marginHorizontal: -20, marginTop: 40 }}><StoreFooter /></View>
    </ScrollView>
  </View>;
}
