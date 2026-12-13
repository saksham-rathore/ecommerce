import { Tabs } from 'expo-router';
import { Compass, House, User } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedBadgeCount } from '@/components/AnimatedBadgeCount';
import { EditorialIcon } from '@/components/EditorialIcon';
import { useStore } from '@/store/useStore';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bagCount = useStore((state) =>
    state.bag.reduce((sum, item) => sum + item.quantity, 0)
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1A1A1A',
        tabBarInactiveTintColor: '#777777',
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 1.2,
          textTransform: 'uppercase',
          marginTop: 0,
        },
        tabBarStyle: {
          display: 'none',
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E6E6E6',
          height: 70 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          elevation: 0,
          shadowColor: '#1A1A1A',
          shadowOpacity: 0,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View className="items-center justify-center">
              <House
                size={21}
                color={color}
                strokeWidth={1.6}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          tabBarIcon: ({ color, focused }) => (
            <View className="items-center justify-center">
              <Compass
                size={21}
                color={color}
                strokeWidth={1.6}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="bag"
        options={{
          title: 'Bag',
          tabBarIcon: ({ color, focused }) => (
            <View className="relative items-center justify-center">
              <EditorialIcon name="cart" size={21} color={String(color)} />
              <AnimatedBadgeCount count={bagCount} active={focused} />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Account',
          tabBarIcon: ({ color, focused }) => (
            <View className="items-center justify-center">
              <User
                size={21}
                color={color}
                strokeWidth={1.6}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
