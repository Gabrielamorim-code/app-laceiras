import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, FAB, SegmentedButtons, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllOutputs, getMonthRevenue, getConsignmentValue, type StockOutput } from '../../services/outputService';
import { getProduct } from '../../services/productService';
import { getContact } from '../../services/contactService';
import { StatusChip } from '../../components/StatusChip';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

export default function OutputsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const [segment, setSegment] = useState('sale');
  const [consFilter, setConsFilter] = useState('pending');
  const [outputs, setOutputs] = useState<(StockOutput & { product_name?: string; contact_name?: string })[]>([]);
  const [monthRev, setMonthRev] = useState(0);
  const [consVal, setConsVal] = useState({ value: 0, count: 0 });
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const statusF = segment === 'consignment' ? (consFilter === 'all' ? undefined : consFilter) : undefined;
        const rows = await getAllOutputs(segment, statusF);
        const enriched = await Promise.all(rows.map(async (o) => {
          const p = await getProduct(o.product_id);
          const c = o.contact_id ? await getContact(o.contact_id) : null;
          return { ...o, product_name: p?.name ?? '?', contact_name: c?.name };
        }));
        const mr = await getMonthRevenue();
        const cv = await getConsignmentValue();
        if (active) { setOutputs(enriched); setMonthRev(mr); setConsVal(cv); }
      } catch {} finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [version, segment, consFilter]));

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <Text style={st.title}>Saídas</Text>
      <SegmentedButtons value={segment} onValueChange={setSegment} style={st.seg}
        buttons={[{ value: 'sale', label: 'Vendas' }, { value: 'consignment', label: 'Consigna\u00e7\u00e3o' }]} />

      {segment === 'sale' ? (
        <View style={st.band}><Text style={st.bandLabel}>Vendido no mês</Text><Text style={st.bandValue}>{formatCurrency(monthRev)}</Text></View>
      ) : (
        <View style={st.band}><Text style={st.bandLabel}>Em poder de terceiros</Text><Text style={st.bandValue}>{consVal.count} peças · {formatCurrency(consVal.value)}</Text></View>
      )}

      {segment === 'consignment' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.filterRow} contentContainerStyle={st.filterContent}>
          {[{ k: 'pending', l: 'Pendentes' }, { k: 'sold', l: 'Vendidas' }, { k: 'returned', l: 'Devolvidas' }].map(f => (
            <Chip key={f.k} selected={consFilter === f.k} onPress={() => setConsFilter(f.k)} style={[st.chip, consFilter === f.k && st.chipActive]}>{f.l}</Chip>
          ))}
        </ScrollView>
      )}

      {loading ? <LoadingSkeleton rows={4} /> : outputs.length === 0 ? (
        segment === 'sale' ? (
          <EmptyState icon="cash-register" title="Nenhuma venda registrada" buttonLabel="Registrar venda" onPress={() => router.push('/output/new?type=sale')} />
        ) : (
          <EmptyState icon="truck-delivery-outline" title="Deixe laços com parceiras e acompanhe aqui" buttonLabel="Registrar consignação" onPress={() => router.push('/output/new?type=consignment')} />
        )
      ) : (
        <ScrollView contentContainerStyle={st.list}>
          {outputs.map(o => (
            <Pressable key={o.id} style={st.row} onPress={() => router.push(`/output/${o.id}`)}>
              <View style={{ flex: 1 }}>
                <Text style={st.rowSub}>{formatDate(o.output_date)}</Text>
                <Text style={st.rowTitle}>{o.product_name}</Text>
                <Text style={st.rowSub}>{o.contact_name ?? 'Venda avulsa'} · {o.quantity} × {formatCurrency(o.unit_price)}</Text>
              </View>
              <View style={st.rowRight}>
                {segment === 'consignment' && <StatusChip status={o.status} />}
                <Text style={st.rowValue}>{formatCurrency(o.total)}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <FAB icon="plus" label="Nova saída" style={st.fab} onPress={() => router.push(`/output/new?type=${segment}`)} color={Colors.text} customSize={48}
        theme={{ colors: { primaryContainer: Colors.gold, onPrimaryContainer: Colors.text } }} />
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { ...TypeScale.title, color: Colors.text, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  seg: { marginHorizontal: Spacing.md, marginBottom: Spacing.sm },
  band: { backgroundColor: Colors.surface, padding: Spacing.md, marginHorizontal: Spacing.md, borderRadius: Radii.lg, marginBottom: Spacing.sm },
  bandLabel: { ...TypeScale.caption, color: Colors.secondary },
  bandValue: { fontSize: 20, fontFamily: Fonts.display, color: Colors.text, marginTop: 2 },
  filterRow: { maxHeight: 48, marginBottom: Spacing.sm },
  filterContent: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  chip: { backgroundColor: Colors.surface, borderRadius: Radii.full },
  chipActive: { backgroundColor: Colors.gold },
  list: { paddingHorizontal: Spacing.md, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border, minHeight: 64 },
  rowTitle: { fontSize: 15, fontFamily: Fonts.bodyMedium, color: Colors.text },
  rowSub: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  rowRight: { alignItems: 'flex-end', gap: 4 },
  rowValue: { fontSize: 15, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  fab: { position: 'absolute', right: Spacing.md, bottom: Spacing.lg, borderRadius: Radii.lg },
});
