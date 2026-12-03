import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from 
'../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllMaterials, getMaterial, type Material } from '../../services/
materialService';
import { createPurchase } from '../../services/purchaseService';
import { getAllContacts, type Contact } from '../../services/
contactService';
export default function NewPurchase() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { materialId = '' } = useLocalSearchParams<{ materialId?: string }>
  ();
  const { bump } = useData();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selMaterial, setSelMaterial] = useState(materialId);
  const [selContact, setSelContact] = useState('');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {