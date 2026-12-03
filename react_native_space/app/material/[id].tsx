import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { Text, Button, IconButton, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getMaterial, deleteMaterial, isMaterialUsedInRecipes } from '../../services/materialService';
import { getPurchasesForMaterial, type Purchase } from '../../services/purchaseService';
import { getProductsUsing, type Product } from '../../services/productService';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

export default function MaterialDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [mat, setMat] = useState<any>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [usedIn, setUsedIn] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');

  useFocusEffect(useCallback(() => {
    if (!id) return;
    let active = true;
    (async () => {
      const [m, p, u] = await Promise.all([getMaterial(id), getPurchasesForMaterial(id), getProductsUsing(id)]);
      if (active) { setMat(m); setPurchases(p); setUsedIn(u); setLoading(false); }
    })();
    return () => { active = false; };
  }, [id, version]));

  const handleDelete = async () => {
    const used = await isMaterialUsedInRecipes(id);
    if (used) { setSnack('Material usado em receitas'); return; }
    Alert.alert('Excluir material?', '', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => { await deleteMaterial(id); bump(); router.back(); } },
    ]);
  };

  if (loading || !mat) return <View style={[s.c, { paddingTop: insets.top }]}><LoadingSkeleton /></View>;

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="pencil" onPress={() => router.push(`/material/edit?id=${id}`)} iconColor={Colors.goldDark} />
          <IconButton icon="delete-outline" onPress={handleDelete} iconColor={Colors.danger} />
        </View>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.name}>{mat.name}</Text>
        <View style={s.stats}>
          <StatBox label="Estoque atual" value={`${mat.current_stock} ${mat.unit}`} />
          <StatBox label="Custo médio" value={formatCurrency(mat.average_cost)} />
          <StatBox label="Estoque mínimo" value={`${mat.min_stock} ${mat.unit}`} />
        </View>
        {usedIn.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Usada em</Text>
            {usedIn.map(p => <Text key={p.id} style={s.usedRow}>{p.name}</Text>)}
          </View>
        )}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Histórico de compras</Text>
          {purchases.length === 0 ? <Text style={s.empty}>Nenhuma compra</Text> : purchases.map(p => (
            <View key={p.id} style={s.purchaseRow}>
              <Text style={s.purchaseDate}>{formatDate(p.purchase_date)}</Text>
              <Text style={s.purchaseDetail}>{p.quantity} {mat.unit} × {formatCurrency(p.unit_price)}</Text>
              <Text style={s.purchaseTotal}>{formatCurrency(p.total_price)}</Text>
            </View>
          ))}
        </View>
        <Button mode="contained" onPress={() => router.push(`/purchase/new?materialId=${id}`)} style={s.btn} labelStyle={s.btnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Registrar compra</Button>
      </ScrollView>
      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={2000}>{snack}</Snackbar>
    </View>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return <View style={s.stat}><Text style={s.statLabel}>{label}</Text><Text style={s.statValue}>{value}</Text></View>;
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.sm },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  name: { ...TypeScale.title, color: Colors.text, marginBottom: Spacing.md },
  stats: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  stat: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: Spacing.md, alignItems: 'center' },
  statLabel: { ...TypeScale.caption, color: Colors.secondary, marginBottom: 4 },
  statValue: { fontSize: 16, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  section: { marginBottom: Spacing.md },
  sectionTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  usedRow: { fontSize: 14, fontFamily: Fonts.body, color: Colors.goldDark, paddingVertical: 4 },
  purchaseRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  purchaseDate: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary, width: 80 },
  purchaseDetail: { fontSize: 14, fontFamily: Fonts.body, color: Colors.text, flex: 1 },
  purchaseTotal: { fontSize: 14, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  empty: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary },
  btn: { borderRadius: Radii.md, marginTop: Spacing.md, height: 48, justifyContent: 'center' },
  btnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
