import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Alert, Platform } from 'react-native';
import { Text, Button, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getOutput, settleConsignment, deleteOutput, type StockOutput } from '../../services/outputService';
import { getProduct } from '../../services/productService';
import { getContact } from '../../services/contactService';
import { StatusChip } from '../../components/StatusChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

export default function OutputDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [output, setOutput] = useState<StockOutput | null>(null);
  const [productName, setProductName] = useState('');
  const [contactName, setContactName] = useState('');
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');

  useFocusEffect(useCallback(() => {
    if (!id) return;
    let active = true;
    (async () => {
      const o = await getOutput(id);
      if (o) {
        const p = await getProduct(o.product_id);
        const c = o.contact_id ? await getContact(o.contact_id) : null;
        if (active) { setOutput(o); setProductName(p?.name ?? '?'); setContactName(c?.name ?? ''); }
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [id, version]));

  const handleSettle = async (action: 'sold' | 'returned') => {
    await settleConsignment(id, action);
    bump();
    setSnack(action === 'sold' ? 'Marcado como vendido' : 'Devolu\u00e7\u00e3o registrada');
  };

  const handleDelete = () => {
    Alert.alert('Excluir sa\u00edda?', 'O estoque ser\u00e1 revertido.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => { await deleteOutput(id); bump(); router.back(); } },
    ]);
  };

  if (loading || !output) return <View style={[s.c, { paddingTop: insets.top }]}><LoadingSkeleton /></View>;

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.titleRow}>
          <Text style={s.title}>{output.type === 'sale' ? 'Venda' : 'Consigna\u00e7\u00e3o'}</Text>
          <StatusChip status={output.status} />
        </View>
        <Text style={s.sub}>{productName} · {output.quantity} un × {formatCurrency(output.unit_price)}</Text>
        <Text style={s.total}>{formatCurrency(output.total)}</Text>
        {contactName ? <Text style={s.contact}>{contactName}</Text> : null}
        <Text style={s.date}>{formatDate(output.output_date)}</Text>
        {output.settled_at ? <Text style={s.date}>Acertado em {formatDate(output.settled_at)}</Text> : null}
        {output.notes ? <Text style={s.notes}>{output.notes}</Text> : null}

        {output.type === 'consignment' && output.status === 'pending' && (
          <>
            <Button mode="contained" onPress={() => handleSettle('sold')} style={s.btn} labelStyle={s.btnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Marcar como vendido</Button>
            <Button mode="outlined" onPress={() => handleSettle('returned')} style={[s.btn, s.outlineBtn]} labelStyle={[s.btnLabel, { color: Colors.goldDark }]}>Registrar devolução</Button>
          </>
        )}
        <Button mode="text" onPress={handleDelete} textColor={Colors.danger} style={{ marginTop: Spacing.lg }}>Excluir saída</Button>
      </ScrollView>
      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={2000}>{snack}</Snackbar>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xs },
  title: { ...TypeScale.title, color: Colors.text },
  sub: { fontSize: 15, fontFamily: Fonts.body, color: Colors.secondary, marginBottom: Spacing.xs },
  total: { fontSize: 28, fontFamily: Fonts.display, color: Colors.text, marginBottom: Spacing.sm },
  contact: { fontSize: 15, fontFamily: Fonts.bodyMedium, color: Colors.goldDark, marginBottom: Spacing.xs },
  date: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary, marginBottom: Spacing.xs },
  notes: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary, marginTop: Spacing.sm },
  btn: { borderRadius: Radii.md, height: 48, justifyContent: 'center', marginTop: Spacing.md },
  btnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
  outlineBtn: { borderColor: Colors.goldDark, borderWidth: 1.5 },
});
