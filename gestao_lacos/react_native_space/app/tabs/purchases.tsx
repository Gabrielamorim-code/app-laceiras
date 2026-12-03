import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 
'react-native';
import { Text, Searchbar, FAB, SegmentedButtons, Chip, Snackbar } from 
'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/
material-design-icons';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, 
formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllMaterials, createMaterial, type Material } from '../../
services/materialService';
import { getAllPurchases, deletePurchase, type Purchase } from '../../
services/purchaseService';
import { getContact } from '../../services/contactService';
import { getMaterial } from '../../services/materialService';
import { EmptyState } from '../../components/EmptyState';
import { StatusChip } from '../../components/StatusChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
const SUGGESTIONS = [
  { name: 'Fita de gorgur\u00e3o 38mm', unit: 'm' }, { name: 'Fita de cetim 
  22mm', unit: 'm' },
  { name: 'Bico de pato', unit: 'un' }, { name: 'Tiara de acetato', unit: 
  'un' },
  { name: 'Cola quente em bast\u00e3o', unit: 'un' }, { name: 'P\u00e9rolas 
  6mm', unit: 'un' },
  { name: 'El\u00e1stico de cabelo', unit: 'un' }, { name: 'Strass', unit: 