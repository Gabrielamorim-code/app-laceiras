import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Stack, ThemeProvider, DefaultTheme } from 'expo-router';
import { PaperProvider, Text } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { paperTheme, Colors } from '../constants/theme';
import { DataProvider } from '../providers/DataProvider';
import { SyncProvider } from '../providers/SyncProvider';
import { useMigrations } from '../db/migrations';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({ PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  const migration = useMigrations();
  const ready = (fontsLoaded || !!fontsError) && migration.success;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // Safety timeout
  useEffect(() => {
    const t = setTimeout(() => SplashScreen.hideAsync(), 5000);
    return () => clearTimeout(t);
  }, []);

  if (!ready) return null;

  const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: Colors.background } };

  return (
    <SafeAreaProvider>
      <PaperProvider theme={paperTheme}>
        <DataProvider>
          <SyncProvider>
            <ThemeProvider value={navTheme}>
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: Colors.background } }} />
            </ThemeProvider>
          </SyncProvider>
        </DataProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
