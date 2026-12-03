import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, Button, IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import Ionicons from '@react-native-vector-icons/ionicons';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { useSync } from '../../providers/SyncProvider';
import { getSettings } from '../../services/settingsService';
import { getProductCount } from '../../services/productService';
import { getPendingCount } from '../../services/productionService';
import { getLowStockCount, getLowStockMaterials, type Material } from '../../services/materialService';
import { getMonthRevenue, getMonthSalesCount, getMonthSettlementCount, getConsignmentValue } from '../../services/outputService';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const sync = useSync();
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState(0);
  const [salesCount, setSalesCount] = useState(0);
  const [settleCount, setSettleCount] = useState(0);
  const [productCount, setProductCount] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [consignment, setConsignment] = useState({ value: 0, count: 0 });
  const [lowItems, setLowItems] = useState<Material[]>([]);
  const [configured, setConfigured] = useState(0);
  const [hasMaterials, setHasMaterials] = useState(false);
  const [hasProducts, setHasProducts] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      try {
        const [s, pc, po, lc, cv, mr, ms, mc, li] = await Promise.all([
          getSettings(), getProductCount(), getPendingCount(), getLowStockCount(),
          getConsignmentValue(), getMonthRevenue(), getMonthSalesCount(), getMonthSettlementCount(), getLowStockMaterials()
        ]);
        if (!active) return;
        setConfigured(s.configured);
        setProductCount(pc); setHasProducts(pc > 0);
        setPendingOrders(po);
        setLowStockCount(lc);
        setConsignment(cv);
        setRevenue(mr); setSalesCount(ms); setSettleCount(mc);
        setLowItems(li);
        setHasMaterials(lc > 0 || pc > 0); // approximate
      } catch {} finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [version]));

  const showChecklist = !hasMaterials && !hasProducts;
  const syncLabel = sync.status === 'not_configured' ? 'N\u00e3o configurado' : sync.status === 'synced' ? 'Sincronizado' : sync.status === 'syncing' ? 'Sincronizando...' : sync.status === 'error' ? 'Erro' : 'Offline';

  if (loading) return <View style={[s.container, { paddingTop: insets.top }]}><LoadingSkeleton rows={4} /></View>;

  return (
    <ScrollView style={[s.container, { paddingTop: insets.top }]} contentContainerStyle={s.content}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.appTitle}>Gestão de Laços</Text>
          <Pressable onPress={() => { sync.syncNow(); }} style={s.syncPill}>
            <View style={[s.syncDot, { backgroundColor: sync.status === 'synced' ? Colors.success : sync.status === 'not_configured' ? Colors.secondary : Colors.gold }]} />
            <Text style={s.syncText}>{syncLabel}</Text>
          </Pressable>
        </View>
        <View style={s.headerIcons}>
          <IconButton icon="account-group-outline" size={24} onPress={() => router.push('/contacts')} accessibilityLabel="Contatos" iconColor={Colors.text} />
          <IconButton icon="cog-outline" size={24} onPress={() => router.push('/settings')} accessibilityLabel="Configurações" iconColor={Colors.text} />
        </View>
      </View>

      {/* Hero */}
      <View style={s.hero}>
        <Text style={s.heroLabel}>Receita do mês</Text>
        <Text style={s.heroAmount}>{formatCurrency(revenue)}</Text>
        <Text style={s.heroSub}>{salesCount} vendas · {settleCount} acertos de consignação</Text>
      </View>

      {showChecklist ? (
        <View style={s.checklist}>
          <Text style={s.checkTitle}>Primeiros passos</Text>
          <CheckItem done={configured === 1} label="Defina margem e mão de obra" onPress={() => router.push('/settings')} />
          <CheckItem done={false} label="Cadastre suas matérias-primas" onPress={() => router.push('/material/edit')} />
          <CheckItem done={false} label="Crie um produto com receita" onPress={() => router.push('/product/edit')} />
          <CheckItem done={false} label="Registre sua primeira produção" onPress={() => router.push('/production/new')} />
        </View>
      ) : (
        <View style={s.kpiGrid}>
          <KPICard label="Produtos" value={String(productCount)} onPress={() => router.push('/tabs/catalog')} />
          <KPICard label="Ordens pendentes" value={String(pendingOrders)} onPress={() => router.push('/tabs/production')} />
          <KPICard label="Estoque baixo" value={String(lowStockCount)} onPress={() => router.push('/tabs/purchases')} danger={lowStockCount > 0} />
          <KPICard label="Em consignação" value={formatCurrency(consignment.value)} sub={`${consignment.count} pe\u00e7as com parceiras`} onPress={() => router.push('/tabs/outputs')} />
        </View>
      )}

      {/* Low stock alerts */}
      {lowItems.length > 0 ? (
        <View style={s.section}>
          <Text style={s.sectionTitle}>Alertas de estoque</Text>
          {lowItems.map(m => (
            <Pressable key={m.id} style={s.alertRow} onPress={() => router.push(`/material/${m.id}`)}>
              <View style={s.alertDot} />
              <View style={{ flex: 1 }}>
                <Text style={s.alertName}>{m.name}</Text>
                <Text style={s.alertSub}>{m.current_stock} {m.unit} (mín. {m.min_stock})</Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={s.section}>
          <View style={s.allGood}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            <Text style={s.allGoodText}>Tudo em ordem no estoque</Text>
          </View>
        </View>
      )}

      {/* Quick actions */}
      <View style={s.quickRow}>
        <Button mode="contained" onPress={() => router.push('/purchase/new')} style={s.quickBtn} labelStyle={s.quickLabel} buttonColor={Colors.gold} textColor={Colors.text}>Nova compra</Button>
        <Button mode="outlined" onPress={() => router.push('/production/new')} style={[s.quickBtn, s.outlineBtn]} labelStyle={[s.quickLabel, { color: Colors.goldDark }]}>Nova ordem</Button>
        <Button mode="outlined" onPress={() => router.push('/output/new')} style={[s.quickBtn, s.outlineBtn]} labelStyle={[s.quickLabel, { color: Colors.goldDark }]}>Nova saída</Button>
      </View>
    </ScrollView>
  );
}

function KPICard({ label, value, sub, onPress, danger }: { label: string; value: string; sub?: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable style={s.kpiCard} onPress={onPress}>
      <Text style={s.kpiLabel}>{label}</Text>
      <Text style={[s.kpiValue, danger ? { color: Colors.danger } : null]}>{value}</Text>
      {sub ? <Text style={s.kpiSub}>{sub}</Text> : null}
    </Pressable>
  );
}

function CheckItem({ done, label, onPress }: { done: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable style={s.checkRow} onPress={onPress}>
      <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={done ? Colors.success : Colors.secondary} />
      <Text style={[s.checkLabel, done && { textDecorationLine: 'line-through', color: Colors.secondary }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.md },
  appTitle: { ...TypeScale.title, color: Colors.text },
  headerIcons: { flexDirection: 'row' },
  syncPill: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.xs },
  syncDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  syncText: { fontSize: 12, fontFamily: Fonts.body, color: Colors.secondary },
  hero: { backgroundColor: Colors.surface, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.gold, padding: Spacing.lg, marginBottom: Spacing.md, alignItems: 'center' },
  heroLabel: { ...TypeScale.caption, color: Colors.secondary, marginBottom: Spacing.xs },
  heroAmount: { fontSize: 36, lineHeight: 42, fontFamily: Fonts.display, color: Colors.text },
  heroSub: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary, marginTop: Spacing.xs },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.md },
  kpiCard: { width: '48%', backgroundColor: Colors.white, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, minWidth: 150, flexGrow: 1 },
  kpiLabel: { ...TypeScale.caption, color: Colors.secondary, marginBottom: Spacing.xs },
  kpiValue: { fontSize: 22, fontFamily: Fonts.display, color: Colors.text },
  kpiSub: { fontSize: 12, fontFamily: Fonts.body, color: Colors.secondary, marginTop: 2 },
  section: { marginBottom: Spacing.md },
  sectionTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  alertRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  alertDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.danger, marginRight: Spacing.sm },
  alertName: { fontSize: 15, fontFamily: Fonts.bodyMedium, color: Colors.text },
  alertSub: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  allGood: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, backgroundColor: Colors.surface, borderRadius: Radii.lg },
  allGoodText: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary, marginLeft: Spacing.sm },
  quickRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  quickBtn: { flex: 1, borderRadius: Radii.md },
  quickLabel: { fontSize: 13, fontFamily: Fonts.bodySemiBold },
  outlineBtn: { borderColor: Colors.goldDark, borderWidth: 1.5 },
  checklist: { backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: Spacing.md, marginBottom: Spacing.md },
  checkTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  checkLabel: { fontSize: 15, fontFamily: Fonts.body, color: Colors.text, marginLeft: Spacing.sm },
});
