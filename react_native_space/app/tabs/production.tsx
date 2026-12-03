import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, FAB, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllOrders, type ProductionOrder } from '../../services/productionService';
import { getProduct } from '../../services/productService';
import { StatusChip } from '../../components/StatusChip';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

const FILTERS = [{ key: 'pending', label: 'Pendentes' }, { key: 'completed', label: 'Conclu\u00eddas' }, { key: 'cancelled', label: 'Canceladas' }, { key: 'all', label: 'Todas' }];

export default function ProductionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const [filter, setFilter] = useState('pending');
  const [orders, setOrders] = useState<(ProductionOrder & { product_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const o = await getAllOrders(filter === 'all' ? undefined : filter);
        const enriched = await Promise.all(o.map(async (ord) => {
          const p = await getProduct(ord.product_id);
          return { ...ord, product_name: p?.name ?? '?' };
        }));
        if (active) setOrders(enriched);
      } catch {} finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [version, filter]));

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <Text style={s.title}>Produção</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow} contentContainerStyle={s.filterContent}>
        {FILTERS.map(f => (
          <Chip key={f.key} selected={filter === f.key} onPress={() => setFilter(f.key)} style={[s.filterChip, filter === f.key && s.filterActive]} textStyle={[s.filterText, filter === f.key && s.filterTextActive]}>{f.label}</Chip>
        ))}
      </ScrollView>
      {loading ? <LoadingSkeleton rows={4} /> : orders.length === 0 ? (
        <EmptyState icon="hammer-wrench" title="Planeje sua produção e descubra o preço ideal" buttonLabel="Criar ordem" onPress={() => router.push('/production/new')} />
      ) : (
        <ScrollView contentContainerStyle={s.list}>
          {orders.map(o => (
            <Pressable key={o.id} style={s.row} onPress={() => router.push(`/production/${o.id}`)}>
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>OP #{o.number}</Text>
                <Text style={s.rowSub}>{o.product_name} · {o.quantity} un</Text>
                <Text style={s.rowSub}>{formatDate(o.completed_at ?? undefined)}</Text>
              </View>
              <View style={s.rowRight}>
                <StatusChip status={o.status} />
                <Text style={s.rowPrice}>{formatCurrency(o.suggested_unit_price)}/un</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <FAB icon="plus" label="Nova ordem" style={s.fab} onPress={() => router.push('/production/new')} color={Colors.text} customSize={48}
        theme={{ colors: { primaryContainer: Colors.gold, onPrimaryContainer: Colors.text } }} />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { ...TypeScale.title, color: Colors.text, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  filterRow: { maxHeight: 48, marginBottom: Spacing.sm },
  filterContent: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  filterChip: { backgroundColor: Colors.surface, borderRadius: Radii.full },
  filterActive: { backgroundColor: Colors.gold },
  filterText: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  filterTextActive: { color: Colors.text, fontFamily: Fonts.bodySemiBold },
  list: { paddingHorizontal: Spacing.md, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border, minHeight: 64 },
  rowTitle: { fontSize: 15, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  rowSub: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  rowRight: { alignItems: 'flex-end', gap: 4 },
  rowPrice: { fontSize: 14, fontFamily: Fonts.bodySemiBold, color: Colors.goldDark },
  fab: { position: 'absolute', right: Spacing.md, bottom: Spacing.lg, borderRadius: Radii.lg },
});
