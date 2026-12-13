import React, { useEffect } from 'react';
import { Text } from '@/components/AppText';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

interface AnimatedBadgeCountProps {
  count: number;
  active?: boolean;
}

export function AnimatedBadgeCount({ count, active }: AnimatedBadgeCountProps) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (count > 0) {
      scale.value = withSequence(
        withSpring(1.38, { damping: 10, stiffness: 360 }),
        withSpring(1, { damping: 12, stiffness: 280 })
      );
    }
  }, [count, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (count <= 0) return null;

  return (
    <Animated.View
      style={animStyle}
      className={`absolute -right-2 -top-1.5 min-w-[18px] h-[18px] px-1 rounded-full items-center justify-center border border-canvas ${
        active ? 'bg-terracotta' : 'bg-obsidian'
      }`}
    >
      <Text className="text-[10px] font-bold text-white leading-none">
        {count > 99 ? '99+' : count}
      </Text>
    </Animated.View>
  );
}
