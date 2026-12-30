import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { ArrowLeft, ImagePlus } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Text } from '@/components/AppText';
import { StoreFooter } from '@/components/StoreFooter';
import { apiRequest, resolveImage } from '@/lib/api';
import { defaultOnboardingImages, OnboardingImages } from '@/lib/onboardingBanners';
import { saveOnboardingImages, sellerSession, uploadSellerImage } from '@/lib/seller';

export default function SellerBannersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [images, setImages] = useState<OnboardingImages>([null, null, null]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await sellerSession.token();
        if (!token) { router.replace('/seller'); return; }
        await apiRequest('/seller/me', { token });
        const result = await apiRequest<{ images: OnboardingImages }>('/onboarding-images');
        if (active) setImages(result.images);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load banners.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  const changeImage = (slot: number, image: string | null) => {
    setImages((current) => current.map((value, index) => index === slot ? image : value) as OnboardingImages);
    setDirty(true);
    setError('');
  };

  const pickImage = async (slot: number) => {
    setError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [11, 10], quality: 0.5, base64: true });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) throw new Error('Could not read that image. Choose another one.');
      if (asset.base64.length * 0.75 > 3 * 1024 * 1024) throw new Error('Choose an image under 3 MB.');
      const token = await sellerSession.token();
      if (!token) throw new Error('Sign in again to upload banners.');
      setBusy(true);
      const uploaded = await uploadSellerImage(asset.base64, asset.mimeType || 'image/jpeg', token);
      changeImage(slot, uploaded.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not upload banner.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const token = await sellerSession.token();
      if (!token) throw new Error('Sign in again to save banners.');
      await saveOnboardingImages(images, token);
      setDirty(false);
      router.back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save banners.');
    } finally {
      setBusy(false);
    }
  };

  return <View style={{ paddingTop: insets.top + 8 }} className="flex-1 bg-canvas">
    <View className="px-5 py-3 border-b border-hairline flex-row items-center gap-4">
      <AnimatedPressable onPress={() => router.back()} accessibilityLabel="Back"><ArrowLeft size={21} color="#1A1A1A" /></AnimatedPressable>
      <Text className="text-sm font-bold text-obsidian">Welcome banners</Text>
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 0 }}>
      <Text className="text-[10px] tracking-[2px] font-bold text-terracotta">SELLER STUDIO</Text>
      <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 34, lineHeight: 42, color: '#1A1A1A', marginTop: 6 }}>Make your first impression.</Text>
      <Text className="mt-3 mb-6 text-xs text-charcoal leading-5">These three images appear when shoppers first open the store. Add an offer banner or collection image to any slide. A near-square image works best.</Text>
      {loading ? <Text className="text-sm text-ash">Loading banners…</Text> : [0, 1, 2].map((slot) => <View key={slot} className="mb-7 border border-hairline bg-surface p-3">
        <Text className="text-xs font-bold text-obsidian mb-3">Slide {slot + 1}</Text>
        <Image source={{ uri: resolveImage(images[slot] || defaultOnboardingImages[slot]) }} style={{ width: '100%', height: 250, backgroundColor: '#F5F5F5' }} contentFit="cover" />
        <View className="flex-row gap-3 mt-3">
          <AnimatedPressable onPress={() => void pickImage(slot)} disabled={busy} accessibilityLabel={`Replace slide ${slot + 1} image`} className="flex-1 bg-obsidian px-3 py-3 flex-row items-center justify-center gap-2"><ImagePlus size={16} color="#FFFFFF" /><Text className="text-xs font-bold text-white">{images[slot] ? 'Replace image' : 'Add image'}</Text></AnimatedPressable>
          {images[slot] && <AnimatedPressable onPress={() => changeImage(slot, null)} disabled={busy} className="border border-hairline px-3 py-3 justify-center"><Text className="text-xs font-bold text-obsidian">Use default</Text></AnimatedPressable>}
        </View>
      </View>)}
      {!!error && <Text className="mb-4 text-xs text-terracotta">{error}</Text>}
      {!loading && <AnimatedPressable onPress={() => void save()} disabled={busy || !dirty} className={`px-5 py-4 items-center ${busy || !dirty ? 'bg-ash' : 'bg-obsidian'}`}><Text className="text-sm font-bold text-white">{busy ? 'Please wait…' : 'Save banners'}</Text></AnimatedPressable>}
      <View style={{ marginHorizontal: -20, marginTop: 40 }}><StoreFooter /></View>
    </ScrollView>
  </View>;
}
