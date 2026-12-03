import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getMaterial, createMaterial, updateMaterial } from '../../services/materialService';

const UNITS = ['m', 'cm', 'un', 'g', 'ml'];

export default function MaterialEdit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { bump } = useData();
  const isEdit = !!id;
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('un');
  const [minStock, setMinStock] = useState('');
  const [initStock, setInitStock] = useState('');
  const [initCost, setInitCost] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      (async () => {
        const m = await getMaterial(id);
        if (m) { setName(m.name); setUnit(m.unit); setMinStock(String(m.min_stock)); }
      })();
    }
  }, [id]);

  const handleSave = async () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Nome obrigat\u00f3rio';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      if (isEdit) {
        await updateMaterial(id, { name: name.trim(), unit, min_stock: parseFloat(minStock) || 0 });
      } else {
        await createMaterial({ name: name.trim(), unit, min_stock: parseFloat(minStock) || 0, current_stock: parseFloat(initStock.replace(',', '.')) || 0, average_cost: parseFloat(initCost.replace(',', '.')) || 0 });
      }
      bump();
      router.back();
    } catch {} finally { setSaving(false); }
  };

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <Text style={s.title}>{isEdit ? 'Editar material' : 'Nova mat\u00e9ria-prima'}</Text>
      </View>
      <ScrollView contentContainerStyle={s.form}>
        <TextInput label="Nome" value={name} onChangeText={setName} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} error={!!errors.name} />
        {errors.name ? <Text style={s.error}>{errors.name}</Text> : null}

        <Text style={s.label}>Unidade</Text>
        <View style={s.row}>
          {UNITS.map(u => <Chip key={u} selected={unit === u} onPress={() => setUnit(u)} style={[s.chip, unit === u && s.chipActive]} textStyle={unit === u ? s.chipTextActive : undefined}>{u}</Chip>)}
        </View>

        <TextInput label="Estoque mínimo" value={minStock} onChangeText={setMinStock} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />

        {!isEdit && (
          <>
            <TextInput label="Estoque inicial (opcional)" value={initStock} onChangeText={setInitStock} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
            <TextInput label="Custo inicial por unidade (opcional)" value={initCost} onChangeText={setInitCost} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
          </>
        )}

        <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving} style={s.saveBtn} labelStyle={s.saveBtnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Salvar</Button>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text },
  form: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  label: { ...TypeScale.caption, color: Colors.secondary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  chip: { borderRadius: Radii.full, backgroundColor: Colors.surface },
  chipActive: { backgroundColor: Colors.gold },
  chipTextActive: { color: Colors.text, fontFamily: Fonts.bodySemiBold },
  input: { marginTop: Spacing.sm, backgroundColor: Colors.white },
  error: { fontSize: 12, color: Colors.danger, marginTop: 2 },
  saveBtn: { marginTop: Spacing.lg, borderRadius: Radii.md, height: 48, justifyContent: 'center' },
  saveBtnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
