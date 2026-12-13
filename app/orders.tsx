import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowLeft, Package, PackageCheck, Sparkles } from 'lucide-react-native';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/AppText';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { StoreFooter } from '@/components/StoreFooter';
import { useStore } from '@/store/useStore';
import { formatCurrencyExact } from '@/utils/format';

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const orders = useStore((s) => s.orders);

  return (
    <View className="flex-1 bg-canvas">
      <View
        style={{ paddingTop: insets.top + 8 }}
        className="px-5 pb-4 border-b border-hairline flex-row items-center justify-between"
      >
        <AnimatedPressable
          haptic
          onPress={() => router.back()}
          className="w-10 h-10 items-center justify-center"
        >
          <ArrowLeft size={18} color="#1A1A1A" />
        </AnimatedPressable>

        <View className="items-center">
          <Text className="text-[10px] font-bold tracking-[2px] text-ash uppercase">
            DISPATCH LOG
          </Text>
          <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 21, color: '#1A1A1A' }}>Order history</Text>
        </View>

        <View className="w-10 h-10" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 0, gap: 14 }}
      >
        {orders.length === 0 ? (
          <Animated.View
            entering={FadeInDown.duration(320)}
            className="py-12 border-b border-hairline items-center mt-4"
          >
            <View className="w-14 h-14 border border-hairline items-center justify-center mb-4">
              <Package size={24} color="#1A1A1A" />
            </View>
            <Text style={{ fontFamily: 'Lastik-Regular', fontSize: 27, color: '#1A1A1A' }}>No orders here yet.</Text>
            <Text className="text-xs text-ash text-center mt-1.5 leading-5">
              Verified orders will appear here after a payment provider and order server are connected. WhatsApp orders are confirmed directly by the seller.
            </Text>
            <AnimatedPressable
              haptic
              onPress={() => router.replace('/(tabs)')}
              className="mt-5 bg-obsidian px-6 py-3 flex-row items-center gap-2"
            >
              <Sparkles size={14} color="#FFFFFF" />
              <Text className="text-xs font-extrabold uppercase tracking-wider text-white">
                Shop Collection
              </Text>
            </AnimatedPressable>
          </Animated.View>
        ) : (
          orders.map((order, idx) => (
            <Animated.View
              key={order.id}
              entering={FadeInDown.delay(idx * 60).springify()}
              className="py-5 border-b border-hairline gap-3"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <PackageCheck size={17} color="#9B7544" />
                  <Text className="text-sm font-black text-obsidian">{order.id}</Text>
                </View>
                <View className="border-b border-sage pb-1">
                  <Text className="text-[10px] font-bold text-sage uppercase">
                    Demo · unverified
                  </Text>
                </View>
              </View>

              <Text className="text-[11px] text-ash">
                Est. Delivery {order.estimatedDelivery} · {order.paymentLabel}
              </Text>

              <View className="gap-2.5 pt-1">
                {order.items.map((item) => (
                  <View key={item.key} className="flex-row items-center gap-3">
                    <Image
                      source={{ uri: item.image }}
                      style={{ width: 46, height: 54, borderRadius: 12 }}
                      contentFit="cover"
                    />
                    <View className="flex-1">
                      <Text numberOfLines={1} className="text-xs font-bold text-obsidian">
                        {item.name}
                      </Text>
                      <Text className="text-[11px] text-ash">
                        Size {item.size} · {item.color.name} · Qty {item.quantity}
                      </Text>
                    </View>
                    <Text className="text-xs font-extrabold text-obsidian">
                      {formatCurrencyExact(item.price * item.quantity)}
                    </Text>
                  </View>
                ))}
              </View>

              <View className="h-[1px] bg-hairline" />

              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-ash">
                  Ship to {order.address.city} ({order.address.label})
                </Text>
                <Text className="text-sm font-black text-obsidian">
                  {formatCurrencyExact(order.total)}
                </Text>
              </View>
            </Animated.View>
          ))
        )}
        <View style={{ marginHorizontal: -20, marginTop: 24 }}><StoreFooter /></View>
      </ScrollView>
    </View>
  );
}
