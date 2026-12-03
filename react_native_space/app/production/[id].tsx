import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Alert, Platform } from 'react-native';
import { Text, Button, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getOrder, completeOrder, cancelOrder, getMaterialNeeds, type ProductionOrder, type MaterialNeed } from '../../services/productionService';
import { getProduct } from '../../services/productService';
import { StatusChip } from '../../components/StatusChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

export default function OrderDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [order, setOrder] = useState<ProductionOrder | null>(null);
  const [productName, setProductName] = useState('');
  const [needs, setNeeds] = useState<MaterialNeed[]>([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');
  const [acting, setActing] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!id) return;
    let active = true;
    (async () => {
      const o = await getOrder(id);
      if (o) {
        const p = await getProduct(o.product_id);
        const n = o.status === 'pending' ? await getMaterialNeeds(o.product_id, o.quantity) : [];
        if (active) { setOrder(o); setProductName(p?.name ?? '?'); setNeeds(n); }
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [id, version]));

  const handleComplete = async () => {
    setActing(true);
    const result = await completeOrder(id);
    setActing(false);
    if (result.ok) { bump(); setSnack('Produ\u00e7\u00e3o conclu\u00edda!'); }
    else if (result.shortages?.length) {
      Alert.alert('Estoque insuficiente', result.shortages.map(s => `${s.name}: falta ${s.short.toFixed(1)} ${s.unit}`).join('\n'));
    }
  };

  const handleCancel = () => {
    Alert.alert('Cancelar ordem?', '', [
      { text: 'N\u00e3o', style: 'cancel' },
      { text: 'Sim', style: 'destructive', onPress: async () => { await cancelOrder(id); bump(); router.back(); } },
    ]);
  };

  if (loading || !order) return <View style={[s.c, { paddingTop: insets.top }]}><LoadingSkeleton /></View>;

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.titleRow}>
          <Text style={s.title}>OP #{order.number}</Text>
          <StatusChip status={order.status} />
        </View>
        <Text style={s.productName}>{productName} · {order.quantity} un</Text>

        <View style={s.card}>
          <Row label="Materiais" value={formatCurrency(order.material_cost)} />
          <Row label="Mão de obra" value={formatCurrency(order.labor_cost)} />
          <Row label="Custo total" value={formatCurrency(order.total_cost)} />
          <Row label={`Margem (${order.profit_margin_percent}%)`} value={formatCurrency(order.total_cost * order.profit_margin_percent / 100)} />
          <View style={s.divider} />
          <Row label="Preço sugerido total" value={formatCurrency(order.suggested_total_price)} bold />
          <Row label="Por unidade" value={formatCurrency(order.suggested_unit_price)} bold />
        </View>

        {needs.length > 0 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Materiais</Text>
            {needs.map(n => (
              <View key={n.id} style={s.needRow}>
                <Text style={s.needName}>{n.name}</Text>
                <Text style={[s.needDetail, n.short > 0 && { color: Colors.danger }]}>{n.needed} / {n.available} {n.unit}</Text>
              </View>
            ))}
          </View>
        )}

        {order.completed_at ? <Text style={s.completedAt}>Concluída em {formatDate(order.completed_at)}</Text> : null}
        {order.notes ? <Text style={s.notes}>{order.notes}</Text> : null}

        {order.status === 'pending' && (
          <>
            <Button mode="contained" onPress={handleComplete} loading={acting} disabled={acting} style={s.btn} labelStyle={s.btnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Concluir produção</Button>
            <Button mode="text" onPress={handleCancel} textColor={Colors.danger} style={{ marginTop: Spacing.sm }}>Cancelar ordem</Button>
          </>
        )}
      </ScrollView>
      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={2000}>{snack}</Snackbar>
    </View>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Text style={[s.rowValue, bold && { fontSize: 16, color: Colors.goldDark }]}>{value}</Text></View>;
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xs },
  title: { ...TypeScale.title, color: Colors.text },
  productName: { fontSize: 16, fontFamily: Fonts.body, color: Colors.secondary, marginBottom: Spacing.md },
  card: { backgroundColor: Colors.white, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, marginBottom: Spacing.md },
  cardTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  rowLabel: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary },
  rowValue: { fontSize: 14, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.sm },
  needRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  needName: { fontSize: 14, fontFamily: Fonts.body, color: Colors.text },
  needDetail: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  completedAt: { fontSize: 14, fontFamily: Fonts.body, color: Colors.success, marginBottom: Spacing.sm },
  notes: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary, marginBottom: Spacing.md },
  btn: { borderRadius: Radii.md, height: 48, justifyContent: 'center', marginTop: Spacing.md },
  btnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
