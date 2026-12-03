import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, TextInput, Button, IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from 
'../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getProduct, getRecipe, getNextSku, saveProduct, 
computeSuggestedPrice } from '../../services/productService';
import { getAllMaterials, type Material } from '../../services/
materialService';
const COLORS = ['#D4AF37', '#E8B4B8', '#A7C7E7', '#C3B1E1', '#B5D8B0', 
'#F4C27A', '#1F1B16', '#C0392B'];
type RecipeEntry = { raw_material_id: string; quantity_used: string };
export default function ProductEdit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { bump } = useData();
  const isEdit = !!id;
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [sku, setSku] = useState('');
  const [color, setColor] = useState(COLORS[0]!);
  const [laborHours, setLaborHours] = useState('');
  const [salePrice, setSalePrice] = useState('');