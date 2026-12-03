import React, { useState, useCallback, useRef } from 'react';
import { View, ScrollView, StyleSheet, Alert, Platform } from 'react-native';
import { Text, Button, IconButton, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getProduct, getRecipe, deleteProduct, type Product, type RecipeRow } from '../../services/productService';
import { getSettings } from '../../services/settingsService';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

export default function ProductDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { version, bump } = useData();
  const [product, setProduct] = useState<Product | null>(null);
  const [recipe, setRecipe] = useState<RecipeRow[]>([]);
  const [settings, setSettingsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');

  useFocusEffect(useCallback(() => {
    if (!id) return;
    let active = true;
    (async () => {
      const [p, r, s] = await Promise.all([getProduct(id), getRecipe(id), getSettings()]);
      if (active) { setProduct(p); setRecipe(r); setSettingsData(s); setLoading(false); }
    })();
    return () => { active = false; };
  }, [id, version]));

  const handleDelete = async () => {
    const result = await deleteProduct(id);
    if (!result.ok) { setSnack(result.reason ?? 'N\u00e3o \u00e9 poss\u00edvel excluir'); return; }
    bump(); router.back();
  };

  if (loading || !product) return <View style={[s.c, { paddingTop: insets.top }]}><LoadingSkeleton /></View>;

  const materialCost = recipe.reduce((sum, r) => sum + r.quantity_used * (r.material_avg_cost ?? 0), 0);
  const laborCost = (product.labor_hours_per_unit ?? 0) * (settings?.labor_cost_per_hour ?? 15);
  const subtotal = materialCost + laborCost;
  const margin = settings?.profit_margin_percent ?? 100;

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="pencil" onPress={() => router.push(`/product/edit?id=${id}`)} iconColor={Colors.goldDark} />
          <IconButton icon="delete-outline" onPress={() => Alert.alert('Excluir produto?', '', [{ text: 'Cancelar' }, { text: 'Excluir', style: 'destructive', onPress: handleDelete }])} iconColor={Colors.danger} />
        </View>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <View style={[s.tile, { backgroundColor: product.color ?? Colors.gold }]}>
          <Text style={s.tileInitial}>{product.name?.[0]?.toUpperCase() ?? '?'}</Text>
        </View>
        <Text style={s.name}>{product.name}</Text>
        <Text style={s.sku}>{product.sku}</Text>

        <View style={s.card}>
          <Text style={s.cardTitle}>Custo e preço</Text>
          <Row label="Custo de materiais" value={formatCurrency(materialCost)} />
          <Row label={`M\u00e3o de obra (${product.labor_hours_per_unit}h)`} value={formatCurrency(laborCost)} />
          <Row label="Subtotal" value={formatCurrency(subtotal)} />
          <Row label={`Margem (${margin}%)`} value={formatCurrency(subtotal * margin / 100)} />
          <View style={s.divider} />
          <Row label="Preço sugerido" value={formatCurrency(product.suggested_price)} bold />
          <Row label="Preço de venda praticado" value={product.sale_price ? formatCurrency(product.sale_price) : '\u2014'} />
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Receita</Text>
          {recipe.map(r => (
            <Row key={r.id} label={`${r.material_name} (${r.quantity_used} ${r.material_unit})`} value={formatCurrency(r.quantity_used * (r.material_avg_cost ?? 0))} />
          ))}
        </View>

        <View style={s.stats}>
          <View style={s.stat}><Text style={s.statLabel}>Em estoque</Text><Text style={s.statValue}>{product.stock_quantity}</Text></View>
        </View>
      </ScrollView>
      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={2000}>{snack}</Snackbar>
    </View>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Text style={[s.rowValue, bold && s.rowBold]}>{value}</Text></View>;
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.sm },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  tile: { width: 80, height: 80, borderRadius: Radii.lg, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: Spacing.md },
  tileInitial: { fontSize: 36, fontFamily: Fonts.display, color: Colors.white },
  name: { ...TypeScale.title, color: Colors.text, textAlign: 'center' },
  sku: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary, textAlign: 'center', marginBottom: Spacing.md },
  card: { backgroundColor: Colors.white, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, marginBottom: Spacing.md },
  cardTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary },
  rowValue: { fontSize: 14, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  rowBold: { fontSize: 16, color: Colors.goldDark },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.sm },
  stats: { flexDirection: 'row', gap: Spacing.sm },
  stat: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: Spacing.md, alignItems: 'center' },
  statLabel: { ...TypeScale.caption, color: Colors.secondary, marginBottom: 4 },
  statValue: { fontSize: 20, fontFamily: Fonts.display, color: Colors.text },
});
