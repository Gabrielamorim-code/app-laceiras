import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Alert, Platform } from 
'react-native';
import { Text, Button, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 
'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, 
formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getOrder, completeOrder, cancelOrder, getMaterialNeeds, type 
ProductionOrder, type MaterialNeed } from '../../services/
productionService';
import { getProduct } from '../../services/productService';
import { StatusChip } from '../../components/StatusChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
export default function OrderDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [order, setOrder] = useState<ProductionOrder | null>(null);
  const [productName, setProductName] = useState('');
  const [needs, setNeeds] = useState<MaterialNeed[]>([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');
  const [acting, setActing] = useState(false);
  useFocusEffect(useCallback(() => {