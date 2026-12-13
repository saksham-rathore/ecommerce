import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import React, { useEffect, useMemo } from 'react';
import { PanResponder, View } from 'react-native';
import Animated, { FadeInUp, FadeOutDown, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Text } from '@/components/AppText';
import { useToastStore } from '@/store/useToastStore';

export function BagToast() {
  const { visible, sequence, title, subtitle, image, hideToast } = useToastStore();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const dragY = useSharedValue(0);
  useEffect(() => { dragY.value = 0; }, [sequence, dragY]);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.value }] }));
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
    onPanResponderMove: (_, gesture) => { dragY.value = Math.max(0, gesture.dy); },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dy > 55 || gesture.vy > 0.8) {
        dragY.value = withTiming(120, { duration: 180 });
        setTimeout(() => {
          if (useToastStore.getState().sequence === sequence) hideToast();
        }, 180);
      } else {
        dragY.value = withSpring(0, { damping: 18, stiffness: 250 });
      }
    },
    onPanResponderTerminate: () => { dragY.value = withSpring(0); },
  }), [dragY, hideToast, sequence]);
  if (!visible) return null;
  return <Animated.View
    key={sequence}
    entering={FadeInUp.duration(420).springify().damping(20).withInitialValues({ opacity: 0, transform: [{ translateY: -110 }] })}
    exiting={FadeOutDown.duration(200)}
    style={{ top: insets.top + 66, zIndex: 50, left: 14, right: 14, position: 'absolute' }}
  >
    <Animated.View style={dragStyle} {...panResponder.panHandlers}>
      <AnimatedPressable
        onPress={() => { hideToast(); router.push('/(tabs)/bag'); }}
        accessibilityLabel="View bag"
        scaleTo={0.99}
        style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6E6E6', borderLeftWidth: 3, borderLeftColor: '#9B7544', padding: 11, flexDirection: 'row', alignItems: 'center', shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 15, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}
      >
        {image ? <Image source={{ uri: image }} style={{ width: 43, height: 50, backgroundColor: '#F5F5F5' }} contentFit="cover" /> : <View className="w-11 h-12 items-center justify-center"><Check size={20} color="#1A1A1A" /></View>}
        <View className="flex-1 ml-3 mr-2"><View className="flex-row items-center gap-1.5"><Check size={13} color="#9B7544" /><Text className="text-xs font-medium text-obsidian">{title}</Text></View><Text numberOfLines={1} className="text-[11px] text-ash mt-1">{subtitle}</Text></View>
        <View className="items-center"><ArrowRight size={17} color="#1A1A1A" strokeWidth={1.5} /><Text className="text-[10px] text-obsidian mt-1">Bag</Text></View>
      </AnimatedPressable>
    </Animated.View>
  </Animated.View>;
}
