import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from 
'../constants/theme';
import { useData } from '../providers/DataProvider';
import { useSync } from '../providers/SyncProvider';
import { getSettings, saveSettings } from '../services/settingsService';
export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bump } = useData();
  const sync = useSync();
  const [margin, setMargin] = useState('100');
  const [labor, setLabor] = useState('15');
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState('');
  useEffect(() => {
    (async () => {
      const s = await getSettings();
      setMargin(String(s.profit_margin_percent));
      setLabor(String(s.labor_cost_per_hour));
    })();
  }, []);