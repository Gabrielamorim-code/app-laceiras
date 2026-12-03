import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, TextInput, Button, SegmentedButtons } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllProducts, type Product } from '../../services/productService';
import { getAllContacts, type Contact } from '../../services/contactService';
import { createOutput } from '../../services/outputService';

export default function NewOutput() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { type: initialType = 'sale' } = useLocalSearchParams<{ type?: string }>();
  const { bump } = useData();
  const [type, setType] = useState(initialType);
  const [products, setProducts] = useState<Product[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selProduct, setSelProduct] = useState('');
  const [selContact, setSelContact] = useState('');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const p = await getAllProducts();
      const c = await getAllContacts(type === 'consignment' ? 'consignee' : undefined);
      setProducts(p); setContacts(c);
    })();
  }, [type]);

  const selectedProd = products.find(p => p.id === selProduct);
  useEffect(() => {
    if (selectedProd) {
      setPrice(String(selectedProd.sale_price ?? selectedProd.suggested_price ?? 0));
    }
  }, [selProduct]);

  const qtyNum = parseInt(qty) || 0;
  const priceNum = parseFloat(price.replace(',', '.')) || 0;
  const total = qtyNum * priceNum;

  const handleSave = async () => {
    const e: Record<string, string> = {};
    if (!selProduct) e.product = 'Selecione um produto';
    if (qtyNum < 1) e.qty = 'Quantidade m\u00ednima: 1';
    if (selectedProd && qtyNum > (selectedProd.stock_quantity ?? 0)) e.qty = `Estoque dispon\u00edvel: ${selectedProd.stock_quantity}`;
    if (type === 'consignment' && !selContact) e.contact = 'Selecione uma parceira';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await createOutput({ type, product_id: selProduct, contact_id: selContact || undefined, quantity: qtyNum, unit_price: priceNum, output_date: new Date().toISOString(), notes: notes || undefined });
      bump(); router.back();
    } catch {} finally { setSaving(false); }
  };

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <Text style={s.title}>Nova saída</Text>
      </View>
      <ScrollView contentContainerStyle={s.form}>
        <SegmentedButtons value={type} onValueChange={setType} style={s.seg}
          buttons={[{ value: 'sale', label: 'Venda direta' }, { value: 'consignment', label: 'Consigna\u00e7\u00e3o' }]} />

        <Text style={s.label}>Produto</Text>
        <View style={s.pickerWrap}>
          {products.map(p => (
            <Pressable key={p.id} onPress={() => setSelProduct(p.id)} style={[s.pChip, selProduct === p.id && s.pChipActive]}>
              <Text style={[s.pChipText, selProduct === p.id && { color: Colors.text }]}>{p.name} ({p.stock_quantity})</Text>
            </Pressable>
          ))}
        </View>
        {errors.product ? <Text style={s.error}>{errors.product}</Text> : null}

        <TextInput label="Quantidade" value={qty} onChangeText={setQty} keyboardType="number-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} error={!!errors.qty} />
        {errors.qty ? <Text style={s.error}>{errors.qty}</Text> : null}

        <TextInput label="Preço unitário (R$)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />

        <Text style={s.label}>Contato {type === 'consignment' ? '(obrigat\u00f3rio)' : '(opcional)'}</Text>
        <View style={s.pickerWrap}>
          <Pressable onPress={() => setSelContact('')} style={[s.pChip, !selContact && s.pChipActive]}>
            <Text style={[s.pChipText, !selContact && { color: Colors.text }]}>Nenhum</Text>
          </Pressable>
          {contacts.map(c => (
            <Pressable key={c.id} onPress={() => setSelContact(c.id)} style={[s.pChip, selContact === c.id && s.pChipActive]}>
              <Text style={[s.pChipText, selContact === c.id && { color: Colors.text }]}>{c.name}</Text>
            </Pressable>
          ))}
        </View>
        {errors.contact ? <Text style={s.error}>{errors.contact}</Text> : null}

        <TextInput label="Observações" value={notes} onChangeText={setNotes} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} multiline />

        <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving} style={s.saveBtn} labelStyle={s.saveBtnLabel} buttonColor={Colors.gold} textColor={Colors.text}>
          Registrar saída · {formatCurrency(total)}
        </Button>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text },
  form: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  seg: { marginBottom: Spacing.md },
  label: { ...TypeScale.caption, color: Colors.secondary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  pickerWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  pChip: { paddingHorizontal: Spacing.sm, paddingVertical: 6, borderRadius: Radii.full, backgroundColor: Colors.surface },
  pChipActive: { backgroundColor: Colors.gold },
  pChipText: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  input: { marginTop: Spacing.sm, backgroundColor: Colors.white },
  error: { fontSize: 12, color: Colors.danger, marginTop: 2 },
  saveBtn: { marginTop: Spacing.lg, borderRadius: Radii.md, height: 48, justifyContent: 'center' },
  saveBtnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
