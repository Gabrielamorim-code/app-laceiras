import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, TextInput, Button, SegmentedButtons } from 
'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from 
'../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllProducts, type Product } from '../../services/
productService';
import { getAllContacts, type Contact } from '../../services/
contactService';
import { createOutput } from '../../services/outputService';
export default function NewOutput() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { type: initialType = 'sale' } = useLocalSearchParams<{ type?: 
  string }>();
  const { bump } = useData();
  const [type, setType] = useState(initialType);
  const [products, setProducts] = useState<Product[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selProduct, setSelProduct] = useState('');
  const [selContact, setSelContact] = useState('');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);