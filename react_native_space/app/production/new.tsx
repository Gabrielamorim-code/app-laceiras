import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllProducts, type Product } from '../../services/productService';
import { computeOrderCosts, getMaterialNeeds, createOrder, type MaterialNeed } from '../../services/productionService';
import { StatusChip } from '../../components/StatusChip';
import { Pressable } from 'react-native';

export default function NewProduction() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bump } = useData();
  const [products, setProducts] = useState<Product[]>([]);
  const [selProduct, setSelProduct] = useState('');
  const [qty, setQty] = useState('1');
  const [laborHours, setLaborHours] = useState('');
  const [notes, setNotes] = useState('');
  const [costs, setCosts] = useState<any>(null);
  const [needs, setNeeds] = useState<MaterialNeed[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => { const p = await getAllProducts(); setProducts(p); })();
  }, []);

  useEffect(() => {
    if (!selProduct) return;
    const q = parseInt(qty) || 1;
    const h = parseFloat(laborHours.replace(',', '.')) || 0;
    (async () => {
      const c = await computeOrderCosts(selProduct, q, h);
      const n = await getMaterialNeeds(selProduct, q);
      setCosts(c); setNeeds(n);
    })();
  }, [selProduct, qty, laborHours]);

  useEffect(() => {
    if (selProduct) {
      const p = products.find(x => x.id === selProduct);
      if (p) setLaborHours(String((p.labor_hours_per_unit ?? 0) * (parseInt(qty) || 1)));
    }
  }, [selProduct, qty]);

  const handleCreate = async (complete: boolean) => {
    const e: Record<string, string> = {};
    if (!selProduct) e.product = 'Selecione um produto';
    if ((parseInt(qty) || 0) < 1) e.qty = 'Quantidade m\u00ednima: 1';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const result = await createOrder({ product_id: selProduct, quantity: parseInt(qty), labor_hours: parseFloat(laborHours.replace(',', '.')) || 0, notes: notes || undefined }, complete);
      if (result.ok) { bump(); router.back(); } else if (result.shortages?.length) { setErrors({ stock: 'Estoque insuficiente para concluir' }); }
    } catch {} finally { setSaving(false); }
  };

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <Text style={s.title}>Nova ordem</Text>
      </View>
      <ScrollView contentContainerStyle={s.form}>
        <Text style={s.label}>Produto</Text>
        <View style={s.pickerWrap}>
          {products.map(p => (
            <Pressable key={p.id} onPress={() => setSelProduct(p.id)} style={[s.pChip, selProduct === p.id && s.pChipActive]}>
              <Text style={[s.pChipText, selProduct === p.id && { color: Colors.text }]}>{p.name}</Text>
            </Pressable>
          ))}
        </View>
        {errors.product ? <Text style={s.error}>{errors.product}</Text> : null}

        <TextInput label="Quantidade" value={qty} onChangeText={setQty} keyboardType="number-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} error={!!errors.qty} />
        {errors.qty ? <Text style={s.error}>{errors.qty}</Text> : null}
        <TextInput label="Horas de mão de obra" value={laborHours} onChangeText={setLaborHours} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
        <TextInput label="Observações" value={notes} onChangeText={setNotes} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} multiline />

        {costs && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Cálculo</Text>
            <Row label="Materiais" value={formatCurrency(costs.materialCost)} />
            <Row label="Mão de obra" value={formatCurrency(costs.laborCost)} />
            <Row label="Custo total" value={formatCurrency(costs.totalCost)} />
            <Row label={`Margem (${costs.margin}%)`} value={formatCurrency(costs.totalCost * costs.margin / 100)} />
            <View style={s.divider} />
            <Row label="Preço sugerido total" value={formatCurrency(costs.suggestedTotal)} bold />
            <Row label="Por unidade" value={formatCurrency(costs.suggestedUnit)} bold />
          </View>
        )}

        {needs.length > 0 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Materiais necessários</Text>
            {needs.map(n => (
              <View key={n.id} style={s.needRow}>
                <Text style={s.needName}>{n.name}</Text>
                <Text style={[s.needDetail, n.short > 0 && { color: Colors.danger }]}>{n.needed} / {n.available} {n.unit} {n.short > 0 ? `(Falta ${n.short.toFixed(1)} ${n.unit})` : ''}</Text>
              </View>
            ))}
          </View>
        )}
        {errors.stock ? <Text style={s.error}>{errors.stock}</Text> : null}

        <Button mode="contained" onPress={() => handleCreate(false)} loading={saving} disabled={saving} style={s.saveBtn} labelStyle={s.saveBtnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Criar ordem</Button>
        <Button mode="outlined" onPress={() => handleCreate(true)} loading={saving} disabled={saving} style={[s.saveBtn, s.outlineBtn]} labelStyle={[s.saveBtnLabel, { color: Colors.goldDark }]}>Criar e concluir</Button>
      </ScrollView>
    </View>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Text style={[s.rowValue, bold && { fontSize: 16, color: Colors.goldDark }]}>{value}</Text></View>;
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text },
  form: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  label: { ...TypeScale.caption, color: Colors.secondary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  pickerWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  pChip: { paddingHorizontal: Spacing.sm, paddingVertical: 6, borderRadius: Radii.full, backgroundColor: Colors.surface },
  pChipActive: { backgroundColor: Colors.gold },
  pChipText: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  input: { marginTop: Spacing.sm, backgroundColor: Colors.white },
  error: { fontSize: 12, color: Colors.danger, marginTop: 2 },
  card: { backgroundColor: Colors.white, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, marginTop: Spacing.md },
  cardTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  rowLabel: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary },
  rowValue: { fontSize: 14, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.sm },
  needRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  needName: { fontSize: 14, fontFamily: Fonts.body, color: Colors.text },
  needDetail: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  saveBtn: { marginTop: Spacing.md, borderRadius: Radii.md, height: 48, justifyContent: 'center' },
  saveBtnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
  outlineBtn: { borderColor: Colors.goldDark, borderWidth: 1.5 },
});
