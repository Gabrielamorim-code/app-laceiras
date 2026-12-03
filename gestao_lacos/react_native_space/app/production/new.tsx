import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from 
'../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllProducts, type Product } from '../../services/
productService';
import { computeOrderCosts, getMaterialNeeds, createOrder, type 
MaterialNeed } from '../../services/productionService';
import { StatusChip } from '../../components/StatusChip';
import { Pressable } from 'react-native';
export default function NewProduction() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bump } = useData();
  const [products, setProducts] = useState<Product[]>([]);
  const [selProduct, setSelProduct] = useState('');
  const [qty, setQty] = useState('1');
  const [laborHours, setLaborHours] = useState('');
  const [notes, setNotes] = useState('');
  const [costs, setCosts] = useState<any>(null);
  const [needs, setNeeds] = useState<MaterialNeed[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {