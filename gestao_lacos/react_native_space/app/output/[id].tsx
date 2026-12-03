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
import { getOutput, settleConsignment, deleteOutput, type StockOutput } 
from '../../services/outputService';
import { getProduct } from '../../services/productService';
import { getContact } from '../../services/contactService';
import { StatusChip } from '../../components/StatusChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
export default function OutputDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [output, setOutput] = useState<StockOutput | null>(null);
  const [productName, setProductName] = useState('');
  const [contactName, setContactName] = useState('');
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');
  useFocusEffect(useCallback(() => {
    if (!id) return;