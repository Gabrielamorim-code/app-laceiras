import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllMaterials, getMaterial, type Material } from '../../services/materialService';
import { createPurchase } from '../../services/purchaseService';
import { getAllContacts, type Contact } from '../../services/contactService';

export default function NewPurchase() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { materialId = '' } = useLocalSearchParams<{ materialId?: string }>();
  const { bump } = useData();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selMaterial, setSelMaterial] = useState(materialId);
  const [selContact, setSelContact] = useState('');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const m = await getAllMaterials();
      const c = await getAllContacts('supplier');
      setMaterials(m);
      setContacts(c);
    })();
  }, []);

  const selectedMat = materials.find(m => m.id === selMaterial);
  const qtyNum = parseFloat(qty.replace(',', '.')) || 0;
  const priceNum = parseFloat(price.replace(',', '.')) || 0;
  const total = qtyNum * priceNum;
  const newStock = (selectedMat?.current_stock ?? 0) + qtyNum;
  const oldAvg = selectedMat?.average_cost ?? 0;
  const oldStock = selectedMat?.current_stock ?? 0;
  const newAvg = oldStock <= 0 ? priceNum : (oldStock * oldAvg + qtyNum * priceNum) / newStock;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!selMaterial) e.material = 'Selecione um material';
    if (qtyNum <= 0) e.qty = 'Quantidade deve ser maior que 0';
    if (priceNum < 0) e.price = 'Pre\u00e7o inv\u00e1lido';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await createPurchase({ raw_material_id: selMaterial, contact_id: selContact || undefined, quantity: qtyNum, unit_price: priceNum, purchase_date: new Date().toISOString() });
      bump();
      router.back();
    } catch {} finally { setSaving(false); }
  };

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <Text style={s.title}>Nova compra</Text>
      </View>
      <ScrollView contentContainerStyle={s.form}>
        <Text style={s.label}>Matéria-prima</Text>
        <View style={s.pickerWrap}>
          {materials.map(m => (
            <Button key={m.id} mode={selMaterial === m.id ? 'contained' : 'outlined'} onPress={() => setSelMaterial(m.id)}
              style={s.pickerItem} labelStyle={s.pickerLabel} buttonColor={selMaterial === m.id ? Colors.gold : undefined}
              textColor={selMaterial === m.id ? Colors.text : Colors.secondary} compact>{m.name}</Button>
          ))}
        </View>
        {errors.material ? <Text style={s.error}>{errors.material}</Text> : null}

        <Text style={s.label}>Fornecedor (opcional)</Text>
        <View style={s.pickerWrap}>
          <Button mode={!selContact ? 'contained' : 'outlined'} onPress={() => setSelContact('')} style={s.pickerItem} labelStyle={s.pickerLabel} compact
            buttonColor={!selContact ? Colors.gold : undefined} textColor={!selContact ? Colors.text : Colors.secondary}>Nenhum</Button>
          {contacts.map(c => (
            <Button key={c.id} mode={selContact === c.id ? 'contained' : 'outlined'} onPress={() => setSelContact(c.id)}
              style={s.pickerItem} labelStyle={s.pickerLabel} buttonColor={selContact === c.id ? Colors.gold : undefined}
              textColor={selContact === c.id ? Colors.text : Colors.secondary} compact>{c.name}</Button>
          ))}
        </View>

        <TextInput label={`Quantidade${selectedMat ? ` (${selectedMat.unit})` : ''}`} value={qty} onChangeText={setQty} keyboardType="decimal-pad" mode="outlined" style={s.input}
          outlineColor={Colors.border} activeOutlineColor={Colors.gold} error={!!errors.qty} />
        {errors.qty ? <Text style={s.error}>{errors.qty}</Text> : null}

        <TextInput label="Preço unitário (R$)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" mode="outlined" style={s.input}
          outlineColor={Colors.border} activeOutlineColor={Colors.gold} error={!!errors.price} />
        {errors.price ? <Text style={s.error}>{errors.price}</Text> : null}

        {selMaterial && qtyNum > 0 ? (
          <View style={s.preview}>
            <Text style={s.previewTitle}>Resumo</Text>
            <Text style={s.previewRow}>Total: {formatCurrency(total)}</Text>
            <Text style={s.previewRow}>Novo estoque: {newStock.toFixed(2)} {selectedMat?.unit}</Text>
            <Text style={s.previewRow}>Novo custo médio: {formatCurrency(newAvg)}</Text>
          </View>
        ) : null}

        <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving} style={s.saveBtn} labelStyle={s.saveBtnLabel}
          buttonColor={Colors.gold} textColor={Colors.text}>Salvar compra</Button>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text },
  form: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  label: { ...TypeScale.caption, color: Colors.secondary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  pickerWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  pickerItem: { borderRadius: Radii.full, marginBottom: Spacing.xs },
  pickerLabel: { fontSize: 13 },
  input: { marginTop: Spacing.sm, backgroundColor: Colors.white },
  error: { fontSize: 12, color: Colors.danger, marginTop: 2 },
  preview: { backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: Spacing.md, marginTop: Spacing.md },
  previewTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  previewRow: { fontSize: 14, fontFamily: Fonts.body, color: Colors.text, marginBottom: 4 },
  saveBtn: { marginTop: Spacing.lg, borderRadius: Radii.md, height: 48, justifyContent: 'center' },
  saveBtnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
