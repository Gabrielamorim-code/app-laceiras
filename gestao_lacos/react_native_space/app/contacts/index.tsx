import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, Searchbar, FAB, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale } from '../../constants/
theme';
import { useData } from '../../providers/DataProvider';
import { getAllContacts, type Contact } from '../../services/
contactService';
import { getConsignmentByContact } from '../../services/outputService';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency } from '../../constants/theme';
const FILTERS = [{ k: '', l: 'Todos' }, { k: 'supplier', l: 
'Fornecedores' }, { k: 'consignee', l: 'Parceiras' }];
const TYPE_LABELS: Record<string, string> = { supplier: 'Fornecedor', 
consignee: 'Parceira', both: 'Ambos' };
export default function ContactsList() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState<(Contact & { pending_value?: 
  number })[]>([]);
  const [loading, setLoading] = useState(true);