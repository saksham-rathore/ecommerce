import React from 'react';
import { ScrollView } from 'react-native';
import { Text } from '@/components/AppText';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ProductDepartment } from '@/types/store';

export type DepartmentFilter = 'All' | ProductDepartment;
export const DEPARTMENTS: DepartmentFilter[] = ['All', 'Girls', 'Women', 'Men', 'Boys', 'Kids'];

export function DepartmentTabs({ selected, onSelect }: { selected: DepartmentFilter; onSelect: (department: DepartmentFilter) => void }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 23 }}>
    {DEPARTMENTS.map((department) => <AnimatedPressable key={department} onPress={() => onSelect(department)} className={`py-2.5 border-b-2 ${selected === department ? 'border-terracotta' : 'border-transparent'}`}>
      <Text className={`text-[14px] ${selected === department ? 'font-bold text-obsidian' : 'text-ash'}`}>{department}</Text>
    </AnimatedPressable>)}
  </ScrollView>;
}
