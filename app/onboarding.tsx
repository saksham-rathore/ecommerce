import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StoreFooter } from '@/components/StoreFooter';
import { Text } from '@/components/AppText';
import { apiRequest, resolveImage } from '@/lib/api';
import { defaultOnboardingImages, OnboardingImages } from '@/lib/onboardingBanners';

const pages = [
  { kicker: '01 / DISCOVER', title: 'A wardrobe with intention.', body: 'Explore considered pieces for women, men and little ones, chosen for everyday life.' },
  { kicker: '02 / MAKE IT YOURS', title: 'The right fit. Your colour.', body: 'Choose the size and colour you love, with the details you need before you decide.' },
  { kicker: '03 / CONNECT', title: 'A personal way to shop.', body: 'Send your selection to our seller on WhatsApp and arrange your order directly.' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [images, setImages] = useState<OnboardingImages>([null, null, null]);
  const page = pages[index];
  useEffect(() => {
    let active = true;
    apiRequest<{ images: OnboardingImages }>('/onboarding-images')
      .then((result) => { if (active) setImages(result.images); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  const finish = async () => {
    await AsyncStorage.setItem('ss-onboarding-complete', 'yes');
    router.back();
  };
  return <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top }}>
    <View className="px-6 py-4 flex-row items-center justify-between"><Text className="text-xs font-bold tracking-[2px] text-obsidian">SS / COLLECTIONS</Text><AnimatedPressable onPress={finish}><Text className="text-xs font-semibold text-ash">Skip</Text></AnimatedPressable></View>
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <Image source={{ uri: resolveImage(images[index] || defaultOnboardingImages[index]) }} style={{ width: '100%', height: 380, backgroundColor: '#F5F5F5' }} contentFit="cover" transition={300} />
      <View className="px-6 pt-8 flex-1">
        <Text className="text-[10px] font-bold tracking-[2.5px] text-terracotta">{page.kicker}</Text>
        <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 38, lineHeight: 44, color: '#1A1A1A', marginTop: 10 }}>{page.title}</Text>
        <Text className="text-sm text-charcoal leading-6 mt-4">{page.body}</Text>
        <View className="flex-row gap-1.5 mt-8">{pages.map((_, i) => <View key={i} style={{ width: i === index ? 28 : 8, height: 3, backgroundColor: i === index ? '#1A1A1A' : '#E6E6E6' }} />)}</View>
      </View>
      <StoreFooter />
    </ScrollView>
    <View className="px-6 pt-4" style={{ paddingBottom: Math.max(insets.bottom, 18) }}><AnimatedPressable onPress={() => index === pages.length - 1 ? void finish() : setIndex(index + 1)} className="h-14 bg-obsidian flex-row items-center justify-between px-5"><Text className="text-sm font-bold text-white">{index === pages.length - 1 ? 'Start exploring' : 'Continue'}</Text><ArrowRight size={18} color="#FFFFFF" /></AnimatedPressable></View>
  </View>;
}
