import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, FAB, SegmentedButtons, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, 
formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllOutputs, getMonthRevenue, getConsignmentValue, type 
StockOutput } from '../../services/outputService';
import { getProduct } from '../../services/productService';
import { getContact } from '../../services/contactService';
import { StatusChip } from '../../components/StatusChip';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
export default function OutputsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const [segment, setSegment] = useState('sale');
  const [consFilter, setConsFilter] = useState('pending');
  const [outputs, setOutputs] = useState<(StockOutput & { product_name?: 
  string; contact_name?: string })[]>([]);
  const [monthRev, setMonthRev] = useState(0);
  const [consVal, setConsVal] = useState({ value: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    let active = true;