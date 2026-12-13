import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { EditorialIcon } from '@/components/EditorialIcon';
import { StoreFooter } from '@/components/StoreFooter';
import { Text } from '@/components/AppText';
import { calculateBagTotals, useStore } from '@/store/useStore';
import { formatCurrencyExact } from '@/utils/format';
import { bagWhatsAppUrl } from '@/utils/whatsapp';

export default function CheckoutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bag = useStore((state) => state.bag);
  const promo = useStore((state) => state.appliedPromo);
  const totals = calculateBagTotals(bag, promo);
  const [opening, setOpening] = useState(false);
  const order = async () => {
    if (opening || bag.length === 0) return;
    setOpening(true);
    try { await Linking.openURL(bagWhatsAppUrl(bag, totals.subtotal, totals.shippingFee, totals.total)); }
    catch { Alert.alert('WhatsApp unavailable', 'Open this store on a device with WhatsApp and try again.'); }
    finally { setTimeout(() => setOpening(false), 900); }
  };
  return <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top + 8 }}>
    <View className="px-5 py-4 border-b border-hairline flex-row items-center gap-4"><AnimatedPressable onPress={() => router.back()} accessibilityLabel="Back to bag"><ArrowLeft size={21} color="#1A1A1A" /></AnimatedPressable><Text className="text-xs font-bold tracking-[2px] text-obsidian">ORDER REVIEW</Text></View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 0 }}>
      <Text className="text-[10px] font-bold tracking-[2.5px] text-terracotta">ALMOST YOURS</Text>
      <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 38, lineHeight: 44, color: '#1A1A1A', marginTop: 7 }}>One last look.</Text>
      <Text className="text-sm text-charcoal leading-6 mt-3">Review your selection. We’ll prepare the details for the seller on WhatsApp.</Text>
      <Text className="text-xs text-ash mt-2">Delivery within {totals.deliveryDays || 7} days · Delivery is charged per item.</Text>
      {bag.length === 0 ? <View className="mt-12 border-t border-hairline py-8"><Text className="text-sm text-ash">Your bag is empty.</Text><AnimatedPressable onPress={() => router.replace('/(tabs)/discover')} className="mt-5 bg-obsidian p-4"><Text className="text-white text-sm font-bold">Browse the collection</Text></AnimatedPressable></View> : <>
        <View className="mt-9 border-t border-hairline">{bag.map((item) => <View key={item.key} className="flex-row gap-4 py-5 border-b border-hairline"><Image source={{ uri: item.image }} style={{ width: 76, height: 94, backgroundColor: '#F5F5F5' }} contentFit="cover" /><View className="flex-1 justify-between"><View><Text className="text-sm font-semibold text-obsidian" numberOfLines={2}>{item.name}</Text><Text className="text-xs text-ash mt-1">{item.color.name} / {item.size} / Qty {item.quantity}</Text></View><Text className="text-sm font-bold text-obsidian">{formatCurrencyExact(item.price * item.quantity)}</Text></View></View>)}</View>
        <View className="pt-6 gap-3"><View className="flex-row justify-between"><Text className="text-xs text-ash">Subtotal</Text><Text className="text-xs text-obsidian">{formatCurrencyExact(totals.subtotal)}</Text></View>{totals.discount > 0 && <View className="flex-row justify-between"><Text className="text-xs text-sage">Discount</Text><Text className="text-xs text-sage">−{formatCurrencyExact(totals.discount)}</Text></View>}<View className="flex-row justify-between"><Text className="text-xs text-ash">Delivery</Text><Text className="text-xs text-obsidian">{totals.shippingFee === 0 ? 'Free' : formatCurrencyExact(totals.shippingFee)}</Text></View><View className="flex-row items-center justify-between border-t border-obsidian pt-4 mt-2"><Text style={{ fontFamily: 'Lastik-Regular', fontSize: 24, color: '#1A1A1A' }}>Estimated total</Text><Text className="text-xl font-bold text-obsidian">{formatCurrencyExact(totals.total)}</Text></View></View>
        <View className="mt-9 bg-surface-muted px-5 py-5"><Text className="text-[10px] font-bold tracking-[2px] text-terracotta">HOW IT WORKS</Text><Text className="text-sm text-charcoal leading-6 mt-2">WhatsApp opens with your items, sizes, colours, and estimated total. Send the message to confirm availability, delivery, and payment with the seller.</Text></View>
        <AnimatedPressable onPress={order} disabled={opening} className="mt-5 h-14 bg-obsidian px-5 flex-row items-center justify-between"><View className="flex-row items-center gap-3"><EditorialIcon name="whatsapp" size={19} /><Text className="text-sm font-bold text-white">{opening ? 'Opening WhatsApp…' : 'Continue to WhatsApp'}</Text></View><ArrowRight size={18} color="#FFFFFF" /></AnimatedPressable>
      </>}
      <View style={{ marginHorizontal: -20, marginTop: 40 }}><StoreFooter /></View>
    </ScrollView>
  </View>;
}
