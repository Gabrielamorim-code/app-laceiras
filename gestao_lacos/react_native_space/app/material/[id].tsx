import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 
'react-native';
import { Text, Button, IconButton, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 
'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, 
formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getMaterial, deleteMaterial, isMaterialUsedInRecipes } from '../../
services/materialService';
import { getPurchasesForMaterial, type Purchase } from '../../services/
purchaseService';
import { getProductsUsing, type Product } from '../../services/
productService';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
export default function MaterialDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [mat, setMat] = useState<any>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [usedIn, setUsedIn] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');
  useFocusEffect(useCallback(() => {