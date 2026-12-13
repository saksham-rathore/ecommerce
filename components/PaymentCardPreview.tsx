import { Wifi } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/AppText';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { CardDetails } from '@/types/store';
import { detectCardNetwork } from '@/utils/format';

interface PaymentCardPreviewProps {
  card: CardDetails;
  isFlipped: boolean;
}

export function PaymentCardPreview({ card, isFlipped }: PaymentCardPreviewProps) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withSpring(isFlipped ? 180 : 0, {
      damping: 16,
      stiffness: 140,
      mass: 0.85,
    });
  }, [isFlipped, rotation]);

  const frontStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [0, 180]);
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden',
      opacity: rotation.value < 90 ? 1 : 0,
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [180, 360]);
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden',
      opacity: rotation.value >= 90 ? 1 : 0,
    };
  });

  const network = detectCardNetwork(card.cardNumber);
  const displayNumber =
    card.cardNumber.trim().length > 0 ? card.cardNumber : '••••  ••••  ••••  4829';
  const displayHolder =
    card.cardHolder.trim().length > 0 ? card.cardHolder.toUpperCase() : 'YOUR NAME';
  const displayExpiry = card.expiry.trim().length > 0 ? card.expiry : '09/29';
  const displayCvv = card.cvv.trim().length > 0 ? card.cvv : '•••';

  return (
    <View className="w-full h-[196px] relative">
      {/* Front of Card */}
      <Animated.View
        style={frontStyle}
        className="absolute inset-0 rounded-sm overflow-hidden shadow-lg"
      >
        <View style={{ flex: 1, padding: 22, justifyContent: 'space-between', backgroundColor: '#1A1A1A' }}>
          <View className="absolute left-0 top-0 bottom-0 w-1.5 bg-terracotta" />

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="w-9 h-6 rounded-md bg-gold/80 border border-white/25" />
              <Wifi size={16} color="#D4D2D8" style={{ transform: [{ rotate: '90deg' }] }} />
            </View>
            <Text className="text-xs font-extrabold tracking-[3px] text-white/90">
              {network}
            </Text>
          </View>

          <View>
            <Text className="text-[19px] font-bold tracking-[2.4px] text-white">
              {displayNumber}
            </Text>
          </View>

          <View className="flex-row items-end justify-between">
            <View className="flex-1 mr-4">
              <Text className="text-[9px] font-semibold tracking-widest text-white/50 uppercase">
                Card Holder
              </Text>
              <Text
                numberOfLines={1}
                className="text-xs font-bold tracking-wider text-white mt-0.5"
              >
                {displayHolder}
              </Text>
            </View>
            <View>
              <Text className="text-[9px] font-semibold tracking-widest text-white/50 uppercase">
                Expires
              </Text>
              <Text className="text-xs font-bold tracking-wider text-white mt-0.5">
                {displayExpiry}
              </Text>
            </View>
          </View>
        </View>
      </Animated.View>

      {/* Back of Card */}
      <Animated.View
        style={backStyle}
        className="absolute inset-0 rounded-sm overflow-hidden shadow-lg"
      >
        <View style={{ flex: 1, paddingVertical: 22, justifyContent: 'space-between', backgroundColor: '#1A1A1A' }}>
          <View className="w-full h-11 bg-black/85 mt-2" />

          <View className="px-6">
            <Text className="text-[9px] font-semibold tracking-widest text-white/50 uppercase mb-1.5 text-right">
              Security Code (CVV)
            </Text>
            <View className="h-10 rounded-lg bg-white/95 px-4 flex-row items-center justify-between">
              <View className="flex-row gap-1">
                <View className="w-16 h-1.5 rounded-full bg-ash/25" />
                <View className="w-10 h-1.5 rounded-full bg-ash/20" />
              </View>
              <Text className="text-sm font-extrabold tracking-[3px] text-obsidian">
                {displayCvv}
              </Text>
            </View>
          </View>

          <View className="px-6 flex-row items-center justify-between">
            <Text className="text-[10px] text-white/55 tracking-wider">
              SS CLOTHING · CARD PREVIEW
            </Text>
            <Text className="text-xs font-extrabold tracking-[3px] text-white/90">
              {network}
            </Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
