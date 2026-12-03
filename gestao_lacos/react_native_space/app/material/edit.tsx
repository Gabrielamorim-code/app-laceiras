import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale } from '../../constants/
theme';
import { useData } from '../../providers/DataProvider';
import { getMaterial, createMaterial, updateMaterial } from '../../services/
materialService';
const UNITS = ['m', 'cm', 'un', 'g', 'ml'];
export default function MaterialEdit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { bump } = useData();
  const isEdit = !!id;
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('un');
  const [minStock, setMinStock] = useState('');
  const [initStock, setInitStock] = useState('');
  const [initCost, setInitCost] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (id) {
      (async () => {