import React from 'react';
import { ScrollView } from 'react-native';
import { Text } from '@/components/AppText';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ProductCategory } from '@/types/store';

interface CategoryPillsProps {
  categories: ProductCategory[];
  selected: ProductCategory;
  onSelect: (category: ProductCategory) => void;
}

export function CategoryPills({ categories, selected, onSelect }: CategoryPillsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 22 }}
      className="py-1"
    >
      {categories.map((category) => {
        const isSelected = category === selected;
        return (
          <AnimatedPressable
            key={category}
            haptic
            scaleTo={0.94}
            onPress={() => onSelect(category)}
            className={`py-2 border-b-2 ${isSelected ? 'border-terracotta' : 'border-transparent'}`}
          >
            <Text
              className={`text-[13px] font-semibold ${
                isSelected ? 'text-obsidian' : 'text-ash'
              }`}
            >
              {category}
            </Text>
          </AnimatedPressable>
        );
      })}
    </ScrollView>
  );
}
