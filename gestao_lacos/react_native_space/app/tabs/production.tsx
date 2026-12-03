import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, FAB, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, 
formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllOrders, type ProductionOrder } from '../../services/
productionService';
import { getProduct } from '../../services/productService';
import { StatusChip } from '../../components/StatusChip';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
const FILTERS = [{ key: 'pending', label: 'Pendentes' }, { key: 
'completed', label: 'Conclu\u00eddas' }, { key: 'cancelled', label: 
'Canceladas' }, { key: 'all', label: 'Todas' }];
export default function ProductionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const [filter, setFilter] = useState('pending');
  const [orders, setOrders] = useState<(ProductionOrder & { product_name?: 
  string })[]>([]);
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    let active = true;