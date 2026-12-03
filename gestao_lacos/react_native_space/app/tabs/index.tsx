import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, Button, IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/
material-design-icons';
import Ionicons from '@react-native-vector-icons/ionicons';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from 
'../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { useSync } from '../../providers/SyncProvider';
import { getSettings } from '../../services/settingsService';
import { getProductCount } from '../../services/productService';
import { getPendingCount } from '../../services/productionService';
import { getLowStockCount, getLowStockMaterials, type Material } from 
'../../services/materialService';
import { getMonthRevenue, getMonthSalesCount, getMonthSettlementCount, 
getConsignmentValue } from '../../services/outputService';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const sync = useSync();
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState(0);
  const [salesCount, setSalesCount] = useState(0);
  const [settleCount, setSettleCount] = useState(0);