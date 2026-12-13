import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ImagePlus, Minus, Plus, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StoreFooter } from '@/components/StoreFooter';
import { CATEGORIES } from '@/data/catalog';
import { API_BASE, resolveImage } from '@/lib/api';
import { apiRequest } from '@/lib/api';
import { saveSellerProduct, sellerSession, uploadSellerImage } from '@/lib/seller';
import { useCatalogStore } from '@/store/useCatalogStore';
import { ProductCategory, ProductDepartment } from '@/types/store';
import { formatCurrency } from '@/utils/format';
import { surchargeForSizeIndex } from '@/utils/pricing';

const categories = CATEGORIES.filter((category): category is Exclude<ProductCategory, 'All'> => category !== 'All');
const departments: ProductDepartment[] = ['Girls', 'Women', 'Men', 'Boys', 'Kids'];
const entries = (text: string) => text.split(',').map((part) => part.trim()).filter(Boolean);
const suggestedSizes: Record<ProductDepartment, string> = {
  Girls: '4-5Y, 6-7Y, 8-9Y, 10-11Y',
  Women: 'XS, S, M, L, XL',
  Men: 'S, M, L, XL, XXL',
  Boys: '4-5Y, 6-7Y, 8-9Y, 10-11Y',
  Kids: '2-3Y, 4-5Y, 6-7Y, 8-9Y',
};

export default function SellerProductScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const sellerProducts = useCatalogStore((s) => s.sellerProducts);
  const refresh = useCatalogStore((s) => s.refresh);
  const existing = sellerProducts.find((product) => product.id === id);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<Exclude<ProductCategory, 'All'>>('Tees');
  const [department, setDepartment] = useState<ProductDepartment>('Girls');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('30');
  const [deliveryDays, setDeliveryDays] = useState('7');
  const [sizeStep, setSizeStep] = useState('20');
  const [returnEligible, setReturnEligible] = useState(true);
  const [description, setDescription] = useState('');
  const [fit, setFit] = useState('');
  const [featured, setFeatured] = useState(false);
  const [sizes, setSizes] = useState(suggestedSizes.Girls);
  const [colorVariants, setColorVariants] = useState('Sand:#C9B89D');
  const [details, setDetails] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await sellerSession.token();
        if (!token) throw new Error('Seller sign-in required.');
        await apiRequest('/seller/me', { token });
        if (active) setAuthorized(true);
      } catch {
        if (active) router.replace('/seller');
      }
    })();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (id && !existing) refresh();
  }, [id, existing?.id, refresh]);
  useEffect(() => {
    if (!existing) return;
    setName(existing.name);
    setSubtitle(existing.subtitle);
    setCategory(existing.category);
    setDepartment(existing.department || 'Girls');
    setPrice(String(existing.price));
    setOriginalPrice(existing.originalPrice == null ? '' : String(existing.originalPrice));
    setDeliveryCharge(String(existing.deliveryCharge ?? 30));
    setDeliveryDays(String(existing.deliveryDays ?? 7));
    setSizeStep(String(existing.sizeStep ?? 20));
    setReturnEligible(existing.returnEligible !== false);
    setDescription(existing.description);
    setFit(existing.fit);
    setFeatured(Boolean(existing.featured));
    setSizes(existing.sizes.join(', '));
    setColorVariants(existing.colors.map((color) => `${color.name}:${color.hex}`).join(', '));
    setDetails(existing.details.join(', '));
    setImages(existing.images.map((url) => url.startsWith(API_BASE) ? url.slice(API_BASE.length) : url));
  }, [existing?.id]);

  const pickImage = async () => {
    setError('');
    try {
      if (images.length >= 8) throw new Error('You can add up to eight photos.');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.5, base64: true });
      if (result.canceled) return;
      const asset = result.assets[0];
      const base64 = asset?.base64;
      if (!base64) throw new Error('Could not read that photo. Choose another image.');
      if (base64.length * 0.75 > 3 * 1024 * 1024) throw new Error('Choose a photo under 3 MB.');
      const token = await sellerSession.token();
      if (!token) throw new Error('Sign in again to upload photos.');
      setBusy(true);
      const uploaded = await uploadSellerImage(base64, asset.mimeType || 'image/jpeg', token);
      setImages((current) => [...current, uploaded.url]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not upload photo.');
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const token = await sellerSession.token();
      if (!token) throw new Error('Sign in again to save products.');
      const amount = Number(price);
      const compareAmount = originalPrice.trim() ? Number(originalPrice) : null;
      const deliveryAmount = Number(deliveryCharge);
      const days = Number(deliveryDays);
      const step = Number(sizeStep);
      const sizeOptions = entries(sizes);
      const baseSize = sizeOptions.includes('S') ? 'S' : sizeOptions[0];
      if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter a valid price.');
      if (compareAmount !== null && (!Number.isFinite(compareAmount) || compareAmount <= amount)) throw new Error('Actual price must be higher than the offer price, or leave it blank.');
      if (!Number.isFinite(deliveryAmount) || deliveryAmount < 0) throw new Error('Enter a valid delivery charge.');
      if (!Number.isInteger(days) || days < 1 || days > 30) throw new Error('Enter delivery days from 1 to 30.');
      if (!Number.isFinite(step) || step < 0 || step > 10000) throw new Error('Enter a valid price increase per size.');
      if (!baseSize || amount - sizeOptions.indexOf(baseSize) * step <= 0) throw new Error('The smallest size needs a price above ₹0.');
      const colors = entries(colorVariants).map((entry) => {
        const separator = entry.lastIndexOf(':');
        const name = entry.slice(0, separator).trim();
        const hex = entry.slice(separator + 1).trim();
        if (!name || !/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error('Use colour entries like Sand:#C9B89D, Ink:#26272B.');
        return { name, hex };
      });
      if (colors.length < 1 || colors.length > 8) throw new Error('Add 1 to 8 colours.');
      if (!id && images.length < colors.length) throw new Error('Add one photo per colour, in the same order as the colours.');
      await saveSellerProduct({
        name: name.trim(), subtitle: subtitle.trim(), category, department, price: amount, baseSize, sizeStep: step, originalPrice: compareAmount, deliveryCharge: deliveryAmount, deliveryDays: days, returnEligible,
        description: description.trim(), fit: fit.trim() || 'Regular fit', featured,
        details: entries(details), sizes: sizeOptions,
        colors,
        images,
      }, token, id);
      await refresh();
      router.back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save product.');
    } finally {
      setBusy(false);
    }
  };
  const field = (label: string, value: string, change: (value: string) => void, placeholder: string, multiline = false) => <View className="mb-5" key={label}>
    <Text className="text-xs font-bold text-obsidian mb-2">{label}</Text>
    <TextInput value={value} onChangeText={change} placeholder={placeholder} placeholderTextColor="#777777" multiline={multiline} style={{ minHeight: multiline ? 96 : 50, textAlignVertical: multiline ? 'top' : 'center' }} className="border-b border-hairline px-0 py-3 text-sm text-obsidian" />
  </View>;
  const moneyField = (label: string, value: string, change: (value: string) => void, minimum: number) => {
    const adjust = (delta: number) => change(String(Math.max(minimum, Math.round(((Number(value) || 0) + delta) * 100) / 100)));
    return <View className="mb-5"><Text className="text-xs font-bold text-obsidian mb-2">{label}</Text><View className="flex-row items-center gap-2"><TextInput value={value} onChangeText={change} keyboardType="decimal-pad" placeholder="0" placeholderTextColor="#777777" className="flex-1 bg-surface border border-hairline px-4 py-3 text-sm text-obsidian" /><AnimatedPressable onPress={() => adjust(-10)} accessibilityLabel={`Decrease ${label} by ₹10`} className="w-11 h-11 border border-hairline bg-surface-muted items-center justify-center"><Minus size={18} color="#1A1A1A" /></AnimatedPressable><AnimatedPressable onPress={() => adjust(10)} accessibilityLabel={`Increase ${label} by ₹10`} className="w-11 h-11 bg-obsidian items-center justify-center"><Plus size={18} color="#FFFFFF" /></AnimatedPressable></View></View>;
  };

  if (!authorized) return <View className="flex-1 bg-canvas items-center justify-center"><Text className="text-sm text-ash">Checking seller access…</Text></View>;

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-canvas">
    <View style={{ paddingTop: insets.top + 8 }} className="px-5 py-3 border-b border-hairline flex-row items-center gap-4">
      <AnimatedPressable onPress={() => router.back()} accessibilityLabel="Back"><ArrowLeft size={21} color="#1A1A1A" /></AnimatedPressable>
      <Text className="text-sm font-bold text-obsidian">{id ? 'Edit product' : 'New product'}</Text>
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 0 }}>
      <Text className="text-[10px] tracking-[2px] font-bold text-terracotta">YOUR COLLECTION</Text>
      <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 38, lineHeight: 44, color: '#1A1A1A', marginBottom: 24 }}>{id ? 'Refine this piece.' : 'Add something new.'}</Text>
      <Text className="text-xs font-bold text-obsidian mb-2">Photos · {images.length}/8</Text>
      <Text className="text-[11px] text-ash mb-3">Add the first photo for each colour in the same order as your colour list.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 18 }}>
        {images.map((image, index) => <View key={image} className="relative"><Image source={{ uri: resolveImage(image) }} style={{ width: 94, height: 116 }} contentFit="cover" /><AnimatedPressable onPress={() => setImages((current) => current.filter((_, i) => i !== index))} className="absolute right-0 top-0 bg-obsidian p-1"><X size={15} color="#FFFFFF" /></AnimatedPressable></View>)}
        <AnimatedPressable onPress={pickImage} disabled={busy || images.length >= 8} className="w-[94px] h-[116px] border border-hairline items-center justify-center bg-surface"><ImagePlus size={24} color="#9B7544" /><Text className="text-[11px] text-ash mt-2">Add photo</Text></AnimatedPressable>
      </ScrollView>
      {field('Product name', name, setName, 'e.g. Linen Day Dress')}
      {field('Short line', subtitle, setSubtitle, 'e.g. Light, easy, everyday')}
      <Text className="text-xs font-bold text-obsidian mb-2">Shop for</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18, marginBottom: 20 }}>
        {departments.map((option) => <AnimatedPressable key={option} onPress={() => { if (!id && Object.values(suggestedSizes).includes(sizes)) setSizes(suggestedSizes[option]); setDepartment(option); }} className={`py-2 border-b-2 ${department === option ? 'border-terracotta' : 'border-transparent'}`}><Text className={`text-xs ${department === option ? 'font-bold text-obsidian' : 'text-ash'}`}>{option}</Text></AnimatedPressable>)}
      </ScrollView>
      <Text className="text-xs font-bold text-obsidian mb-2">Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18, marginBottom: 20 }}>
        {categories.map((option) => <AnimatedPressable key={option} onPress={() => setCategory(option)} className={`py-2 border-b-2 ${category === option ? 'border-terracotta' : 'border-transparent'}`}><Text className={`text-xs ${category === option ? 'font-bold text-obsidian' : 'text-ash'}`}>{option}</Text></AnimatedPressable>)}
      </ScrollView>
      {moneyField(`Offer / selling price for ${entries(sizes).includes('S') ? 'S' : entries(sizes)[0] || 'base size'} (₹)`, price, setPrice, 1)}
      <View className="mb-5"><Text className="text-xs font-bold text-obsidian mb-2">Actual price before offer (₹) · optional</Text><TextInput value={originalPrice} onChangeText={setOriginalPrice} keyboardType="decimal-pad" placeholder="Leave blank if there is no offer" placeholderTextColor="#777777" className="bg-surface border border-hairline px-4 py-3 text-sm text-obsidian" /></View>
      {moneyField('Delivery per item (₹)', deliveryCharge, setDeliveryCharge, 0)}
      <View className="mb-5"><Text className="text-xs font-bold text-obsidian mb-2">Delivery within (days)</Text><TextInput value={deliveryDays} onChangeText={setDeliveryDays} keyboardType="number-pad" placeholder="7" placeholderTextColor="#777777" className="bg-surface border border-hairline px-4 py-3 text-sm text-obsidian" /></View>
      <Text className="text-xs font-bold text-obsidian mb-2">Returns</Text>
      <View className="flex-row gap-2 mb-5"><AnimatedPressable onPress={() => setReturnEligible(true)} className={`flex-1 p-3 border ${returnEligible ? 'bg-obsidian border-obsidian' : 'bg-surface border-hairline'}`}><Text className={`text-xs font-bold ${returnEligible ? 'text-white' : 'text-obsidian'}`}>Returns accepted</Text></AnimatedPressable><AnimatedPressable onPress={() => setReturnEligible(false)} className={`flex-1 p-3 border ${returnEligible ? 'bg-surface border-hairline' : 'bg-obsidian border-obsidian'}`}><Text className={`text-xs font-bold ${returnEligible ? 'text-obsidian' : 'text-white'}`}>Final sale</Text></AnimatedPressable></View>
      {field('Description', description, setDescription, 'Tell buyers about the piece and how it feels.', true)}
      {field('Fit', fit, setFit, 'e.g. Relaxed fit')}
      <AnimatedPressable onPress={() => setFeatured((current) => !current)} className="mb-5 flex-row items-center gap-3">
        <View className={`w-5 h-5 border items-center justify-center ${featured ? 'bg-obsidian border-obsidian' : 'border-hairline bg-surface'}`}>{featured && <Text className="text-xs text-white">✓</Text>}</View>
        <Text className="text-xs text-obsidian">Feature this piece on the home screen</Text>
      </AnimatedPressable>
      {field('Sizes · smallest to largest, comma separated', sizes, setSizes, 'XS, S, M, L')}
      {moneyField('Increase per size (₹)', sizeStep, setSizeStep, 0)}
      <Text className="text-xs text-ash -mt-3 mb-5">Size prices: {entries(sizes).map((size, index, options) => `${size} ${formatCurrency(Math.max(0, Number(price) || 0) + surchargeForSizeIndex(index, options.includes('S') ? options.indexOf('S') : 0, Number(sizeStep) || 0))}`).join('  ·  ')}</Text>
      {field('Colours · name:#HEX, comma separated', colorVariants, setColorVariants, 'Sand:#C9B89D, Ink:#26272B')}
      <View className="flex-row gap-3 -mt-2 mb-5">{entries(colorVariants).map((entry) => { const [name, hex] = entry.split(':'); return /^#[0-9a-fA-F]{6}$/.test(hex?.trim() || '') ? <View key={entry} className="flex-row items-center gap-1"><View style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: hex.trim(), borderWidth: 1, borderColor: '#E6E6E6' }} /><Text className="text-[11px] text-ash">{name.trim()}</Text></View> : null; })}</View>
      {field('Details · comma separated', details, setDetails, 'Cotton, Hand wash cold', true)}
      {!!error && <Text className="text-xs text-terracotta mb-4">{error}</Text>}
      <AnimatedPressable onPress={save} disabled={busy} className="bg-obsidian py-4 items-center"><Text className="text-sm font-bold text-white">{busy ? 'Working…' : id ? 'Save changes' : 'Publish product'}</Text></AnimatedPressable>
      <View style={{ marginHorizontal: -20, marginTop: 40 }}><StoreFooter /></View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
