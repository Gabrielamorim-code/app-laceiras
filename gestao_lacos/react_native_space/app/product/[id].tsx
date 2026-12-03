import React, { useState, useCallback, useRef } from 'react';
import { View, ScrollView, StyleSheet, Alert, Platform } from 
'react-native';
import { Text, Button, IconButton, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 
'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from 
'../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getProduct, getRecipe, deleteProduct, type Product, type 
RecipeRow } from '../../services/productService';
import { getSettings } from '../../services/settingsService';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
export default function ProductDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [product, setProduct] = useState<Product | null>(null);
  const [recipe, setRecipe] = useState<RecipeRow[]>([]);
  const [settings, setSettingsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');
  useFocusEffect(useCallback(() => {
    if (!id) return;
    let active = true;
    (async () => {