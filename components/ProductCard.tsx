import { Image } from 'expo-image';
import { Heart } from 'lucide-react-native';
import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/AppText';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Product } from '@/types/store';
import { formatCurrency } from '@/utils/format';
import { triggerMediumHaptic } from '@/utils/haptics';
import { baseSizeForProduct, originalPriceForSize, priceForSize } from '@/utils/pricing';

interface ProductCardProps {
  product: Product;
  index: number;
  isWishlisted: boolean;
  onPress: () => void;
  onToggleWishlist: () => void;
  compact?: boolean;
  minimal?: boolean;
}

export function ProductCard({
  product,
  index,
  isWishlisted,
  onPress,
  onToggleWishlist,
  compact = false,
  minimal = false,
}: ProductCardProps) {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = compact ? 172 : (Math.min(windowWidth, 430) - 54) / 2;
  const displaySize = baseSizeForProduct(product);
  const offerPrice = priceForSize(product, displaySize);
  const actualPrice = originalPriceForSize(product, displaySize);
  const hasOffer = actualPrice != null && actualPrice > offerPrice;
  const heartScale = useSharedValue(1);

  const heartAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));


  const handleHeart = () => {
    triggerMediumHaptic();
    heartScale.value = withSequence(
      withSpring(1.38, { damping: 9, stiffness: 360 }),
      withSpring(1, { damping: 12, stiffness: 260 })
    );
    onToggleWishlist();
  };


  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * 55)
        .duration(420)
        .springify()
        .damping(18)}
      style={{ width: cardWidth, flexShrink: 0 }}
    >
      <AnimatedPressable scaleTo={0.97} onPress={onPress} className="w-full">
        <View className={minimal ? 'relative overflow-hidden bg-[#EEEDEB]' : 'relative overflow-hidden bg-surface-muted'}>
          <Image
            source={{ uri: product.images[0] }}
            style={{ width: cardWidth, height: cardWidth * (minimal ? 1.34 : 1.28) }}
            contentFit="cover"
            transition={280}
          />

          {!minimal && product.badge && (
            <View className="absolute top-0 left-0 bg-obsidian px-2.5 py-1">
              <Text className="text-[9px] font-bold tracking-widest text-white uppercase">
                {product.badge}
              </Text>
            </View>
          )}

          <AnimatedPressable
            onPress={handleHeart}
            hitSlop={10}
            className="absolute top-2 right-2 w-9 h-9 items-center justify-center"
          >
            <Animated.View style={heartAnimStyle}>
              <Heart
                size={minimal ? 17 : 15}
                color={isWishlisted ? '#9B7544' : '#1A1A1A'}
                fill={isWishlisted ? '#9B7544' : 'transparent'}
                strokeWidth={1.7}
              />
            </Animated.View>
          </AnimatedPressable>

        </View>

        <View className={minimal ? 'pt-3' : 'pt-2.5'}>
          {!minimal && <View className="flex-row items-center justify-between mb-1">
            <Text className="text-[10px] text-ash" numberOfLines={1}>{product.department || 'Girls'} / {product.category}</Text>
            <View className="flex-row items-center gap-1">
              {product.colors.slice(0, 3).map((color) => (
                <View
                  key={color.name}
                  style={{ backgroundColor: color.hex }}
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                />
              ))}
              {product.colors.length > 3 && (
                <Text className="text-[10px] text-ash ml-0.5">
                  +{product.colors.length - 3}
                </Text>
              )}
            </View>
          </View>}

          <Text
            numberOfLines={1}
            className={minimal ? 'text-[13px] text-obsidian' : 'text-[14px] font-semibold text-obsidian'}
          >
            {product.name}
          </Text>
          {!minimal && <Text numberOfLines={1} className="text-[11px] text-ash mt-1">
            {product.subtitle}
          </Text>}

          <View className={`flex-row flex-wrap items-center gap-1.5 ${minimal ? 'mt-1' : 'mt-2'}`}>
            <Text className={minimal ? 'text-[13px] text-charcoal' : 'text-[14px] font-semibold text-obsidian'}>
              {formatCurrency(offerPrice)}
            </Text>
            {hasOffer && (
              <Text className="text-[12px] text-ash line-through">
                {formatCurrency(actualPrice)}
              </Text>
            )}
          </View>
          <Text numberOfLines={2} className="text-[10px] text-ash mt-1">
            {hasOffer
              ? `Offer price for size ${displaySize} · Save ${formatCurrency(actualPrice - offerPrice)}`
              : `Price for size ${displaySize}`}
          </Text>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}
