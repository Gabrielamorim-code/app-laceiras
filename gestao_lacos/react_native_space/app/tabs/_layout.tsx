import React from 'react';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialDesignIcons from '@react-native-vector-icons/
material-design-icons';
import { Colors, Fonts } from '../../constants/theme';
import type { ColorValue } from 'react-native';
import type { ComponentProps } from 'react';
type IconName = ComponentProps<typeof MaterialDesignIcons>['name'];
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.goldDark,
        tabBarInactiveTintColor: '#8A8378',
        tabBarLabelStyle: { fontFamily: Fonts.bodyMedium, fontSize: 12 },
        tabBarStyle: { backgroundColor: Colors.white, borderTopWidth: 1, 
        borderTopColor: Colors.border, paddingBottom: insets.bottom, 
        height: 60 + insets.bottom },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ 
      color, size }: { color: ColorValue; size: number }) => 
      <MaterialDesignIcons name="view-dashboard-outline" size={size} color=
      {color} /> }} />
      <Tabs.Screen name="purchases" options={{ title: 'Compras', 