import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Check,
  Tag,
  Truck,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '@/components/AppText';
import Animated, {
  FadeIn,
  FadeInDown,
  LinearTransition,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { EditorialIcon } from '@/components/EditorialIcon';
import { ProductCard } from '@/components/ProductCard';
import { SwipeableBagItem } from '@/components/SwipeableBagItem';
import { StoreSidebar } from '@/components/StoreSidebar';
import { useCatalogStore } from '@/store/useCatalogStore';
import {
  calculateBagTotals,
  useStore,
} from '@/store/useStore';
import { formatCurrencyExact } from '@/utils/format';
import { triggerErrorHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { bagWhatsAppUrl } from '@/utils/whatsapp';

export default function BagScreen() {
  const insets = useSafeAreaInsets();
  const { height: viewportHeight } = useWindowDimensions();
  const router = useRouter();
  const [openingOrder, setOpeningOrder] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(130);

  const bag = useStore((s) => s.bag);
  const wishlist = useStore((s) => s.wishlist);
  const appliedPromo = useStore((s) => s.appliedPromo);

  const updateQuantity = useStore((s) => s.updateQuantity);
  const removeFromBag = useStore((s) => s.removeFromBag);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const applyPromoCode = useStore((s) => s.applyPromoCode);
  const removePromoCode = useStore((s) => s.removePromoCode);
  const products = useCatalogStore((s) => s.products);

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const totals = calculateBagTotals(bag, appliedPromo);

  const handleApplyPromo = (codeOverride?: string) => {
    const code = codeOverride ?? promoInput;
    const res = applyPromoCode(code);
    setPromoFeedback(res);
    if (res.ok) {
      triggerSuccessHaptic();
      setPromoInput('');
    } else {
      triggerErrorHaptic();
    }
  };

  const handleOrder = async () => {
    if (openingOrder || bag.length === 0) return;
    setOpeningOrder(true);
    try {
      await Linking.openURL(bagWhatsAppUrl(bag, totals.subtotal, totals.shippingFee, totals.total));
    } catch {
      Alert.alert('WhatsApp unavailable', 'Install WhatsApp or open this store on a device with WhatsApp.');
    } finally {
      setTimeout(() => setOpeningOrder(false), 900);
    }
  };

  return (
    <View style={{ paddingTop: insets.top + 8 }} className="flex-1 bg-canvas">
      {/* Header */}
      <View onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)} className="px-5 pt-2 pb-5 flex-row items-end justify-between border-b border-hairline">
        <View>
          <AnimatedPressable onPress={() => setMenuOpen(true)} accessibilityLabel="Open menu" className="w-11 h-11 justify-center mb-1"><EditorialIcon name="menu" size={21} /></AnimatedPressable>
          <Text className="text-[10px] font-bold tracking-[2.5px] text-terracotta uppercase">
            YOUR SELECTION
          </Text>
          <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 38, lineHeight: 43, color: '#1A1A1A' }}>
            The bag
          </Text>
        </View>
        {bag.length > 0 && (
          <View className="border-b border-obsidian pb-1">
            <Text className="text-xs font-bold text-obsidian">
              {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}
            </Text>
          </View>
        )}
      </View>

      {bag.length === 0 ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          <Animated.View
            entering={FadeInDown.duration(360)}
            style={{ minHeight: Math.max(390, viewportHeight - insets.top - 8 - headerHeight), paddingHorizontal: 24, paddingVertical: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <EditorialIcon name="cart" size={23} />
            <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 27, lineHeight: 35, color: '#1A1A1A', textAlign: 'center', marginTop: 22 }}>
              Your bag is empty.
            </Text>
            <Text style={{ fontSize: 12, lineHeight: 20, color: '#777777', textAlign: 'center', marginTop: 8, maxWidth: 260 }}>
              Discover something you love, then choose your size and colour.
            </Text>
            <AnimatedPressable
              haptic
              onPress={() => router.push('/(tabs)/discover')}
              style={{ marginTop: 28, minWidth: 220, height: 48, paddingHorizontal: 22, backgroundColor: '#1A1A1A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '500', color: '#FFFFFF' }}>Explore collection</Text>
              <ArrowRight size={15} color="#FFFFFF" strokeWidth={1.5} />
            </AnimatedPressable>
          </Animated.View>

          <View style={{ borderTopWidth: 1, borderTopColor: '#E6E6E6', paddingTop: 30, paddingBottom: 20 }}>
            <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 23, color: '#1A1A1A', marginHorizontal: 20, marginBottom: 18 }}>
              Pieces to explore
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
            >
              {products.slice(0, 4).map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  compact
                  isWishlisted={wishlist.includes(product.id)}
                  onPress={() => router.push(`/product/${product.id}`)}
                  onToggleWishlist={() => toggleWishlist(product.id)}
                />
              ))}
            </ScrollView>
          </View>
        </ScrollView>
      ) : (
        <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 24 }}
          >
            {/* Delivery policy */}
            <Animated.View
              entering={FadeIn.duration(300)}
              className="py-4 border-b border-hairline"
            >
              <View className="flex-row items-center gap-2">
                <Truck size={16} color="#1A1A1A" strokeWidth={1.5} />
                <Text className="text-xs text-obsidian">Delivery within {totals.deliveryDays} days</Text>
              </View>
              <Text className="text-[11px] text-ash mt-1.5">Delivery is calculated for each item in your bag.</Text>
            </Animated.View>

            {/* Bag Items */}
            {bag.map((item) => (
              <SwipeableBagItem
                key={item.key}
                item={item}
                onIncrement={() => updateQuantity(item.key, 1)}
                onDecrement={() => updateQuantity(item.key, -1)}
                onRemove={() => removeFromBag(item.key)}
                onPressProduct={() => router.push(`/product/${item.productId}`)}
              />
            ))}

            {/* Promo Code Card */}
            <Animated.View
              layout={LinearTransition.springify()}
              className="py-4 border-t border-hairline"
            >
              <View className="flex-row items-center gap-2 mb-2.5">
                <Tag size={14} color="#9B7544" />
                <Text className="text-xs font-extrabold uppercase tracking-wider text-obsidian">
                  Promo Code
                </Text>
              </View>

              {appliedPromo ? (
                <View className="flex-row items-center justify-between bg-sage/10 border border-sage/30 rounded-sm px-3.5 py-3">
                  <View className="flex-row items-center gap-2 flex-1">
                    <Check size={16} color="#9B7544" strokeWidth={2.5} />
                    <View className="flex-1">
                      <Text className="text-xs font-extrabold text-sage">
                        {appliedPromo.code} APPLIED
                      </Text>
                      <Text className="text-[11px] text-charcoal">
                        {appliedPromo.description}
                      </Text>
                    </View>
                  </View>
                  <AnimatedPressable
                    haptic
                    onPress={() => {
                      removePromoCode();
                      setPromoFeedback(null);
                    }}
                    className="w-7 h-7 items-center justify-center"
                  >
                    <X size={14} color="#1A1A1A" />
                  </AnimatedPressable>
                </View>
              ) : (
                <>
                  <View className="flex-row items-center gap-2">
                    <TextInput
                      value={promoInput}
                      onChangeText={setPromoInput}
                      autoCapitalize="characters"
                      placeholder="Enter code (e.g. SS15)"
                      placeholderTextColor="#777777"
                      className="flex-1 bg-surface-muted rounded-sm px-4 py-3 text-xs font-bold text-obsidian border border-hairline"
                    />
                    <AnimatedPressable
                      haptic
                      onPress={() => handleApplyPromo()}
                      className="bg-obsidian px-5 py-3.5 rounded-sm"
                    >
                      <Text className="text-xs font-extrabold text-white uppercase tracking-wider">
                        Apply
                      </Text>
                    </AnimatedPressable>
                  </View>


                  {promoFeedback && !promoFeedback.ok && (
                    <Text className="text-[11px] font-semibold text-terracotta mt-2">
                      {promoFeedback.message}
                    </Text>
                  )}
                </>
              )}
            </Animated.View>

            {/* Totals Breakdown */}
            <View className="py-5 border-t border-hairline gap-2.5">
              <View className="flex-row justify-between">
                <Text className="text-xs text-ash">Subtotal</Text>
                <Text className="text-xs font-bold text-obsidian">
                  {formatCurrencyExact(totals.subtotal)}
                </Text>
              </View>

              {totals.discount > 0 && (
                <View className="flex-row justify-between">
                  <Text className="text-xs font-semibold text-sage">
                    Promo Discount ({appliedPromo?.code})
                  </Text>
                  <Text className="text-xs font-bold text-sage">
                    -{formatCurrencyExact(totals.discount)}
                  </Text>
                </View>
              )}

              <View className="flex-row justify-between">
                <Text className="text-xs text-ash">
                  Delivery · {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}
                </Text>
                <Text className="text-xs font-bold text-obsidian">
                  {totals.shippingFee === 0
                    ? 'FREE'
                    : formatCurrencyExact(totals.shippingFee)}
                </Text>
              </View>

              <View className="h-[1px] bg-hairline my-1" />

              <View className="flex-row justify-between items-center">
                <Text className="text-sm font-extrabold text-obsidian">Total</Text>
                <Text className="text-lg font-black text-obsidian">
                  {formatCurrencyExact(totals.total)}
                </Text>
              </View>
            </View>
            <AnimatedPressable
              haptic
              onPress={handleOrder}
              disabled={openingOrder}
              className="h-14 mt-2 bg-obsidian flex-row items-center justify-center gap-2"
            >
              <EditorialIcon name="whatsapp" size={17} />
              <Text className="text-xs font-extrabold tracking-widest text-white uppercase">
                Order on WhatsApp
              </Text>
              <ArrowRight size={15} color="#FFFFFF" />
            </AnimatedPressable>
          </ScrollView>
      )}
      <StoreSidebar visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}
