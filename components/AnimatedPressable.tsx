import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

import { triggerLightHaptic } from '@/utils/haptics';

interface AnimatedPressableProps extends PressableProps {
  children: React.ReactNode;
  scaleTo?: number;
  haptic?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export function AnimatedPressable({
  children,
  scaleTo = 0.96,
  haptic = false,
  onPressIn,
  onPressOut,
  onPress,
  className,
  style,
  ...rest
}: AnimatedPressableProps) {
  return (
    <Pressable
      {...rest}
      className={className}
      style={({ pressed }) => [style, { transform: [{ scale: pressed ? scaleTo : 1 }] }]}
      onPressIn={(e) => {
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) triggerLightHaptic();
        onPress?.(e);
      }}
    >
      {children}
    </Pressable>
  );
}
