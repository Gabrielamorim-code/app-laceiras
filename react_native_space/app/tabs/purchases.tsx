import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { Text, Searchbar, FAB, SegmentedButtons, Chip, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency, formatDate } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllMaterials, createMaterial, type Material } from '../../services/materialService';
import { getAllPurchases, deletePurchase, type Purchase } from '../../services/purchaseService';
import { getContact } from '../../services/contactService';
import { getMaterial } from '../../services/materialService';
import { EmptyState } from '../../components/EmptyState';
import { StatusChip } from '../../components/StatusChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

const SUGGESTIONS = [
  { name: 'Fita de gorgur\u00e3o 38mm', unit: 'm' }, { name: 'Fita de cetim 22mm', unit: 'm' },
  { name: 'Bico de pato', unit: 'un' }, { name: 'Tiara de acetato', unit: 'un' },
  { name: 'Cola quente em bast\u00e3o', unit: 'un' }, { name: 'P\u00e9rolas 6mm', unit: 'un' },
  { name: 'El\u00e1stico de cabelo', unit: 'un' }, { name: 'Strass', unit: 'un' },
];

export default function PurchasesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version, bump } = useData();
  const [segment, setSegment] = useState('materials');
  const [search, setSearch] = useState('');
  const [materials, setMaterials] = useState<Material[]>([]);
  const [purchases, setPurchases] = useState<(Purchase & { material_name?: string; material_unit?: string; supplier_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const mats = await getAllMaterials(search);
        const purs = await getAllPurchases();
        // enrich purchases
        const enriched = await Promise.all(purs.map(async (p) => {
          const mat = await getMaterial(p.raw_material_id);
          const sup = p.contact_id ? await getContact(p.contact_id) : null;
          return { ...p, material_name: mat?.name ?? '?', material_unit: mat?.unit ?? 'un', supplier_name: sup?.name };
        }));
        if (active) { setMaterials(mats); setPurchases(enriched); }
      } catch {} finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [version, search]));

  const handleQuickAdd = async (name: string, unit: string) => {
    await createMaterial({ name, unit });
    bump();
    setSnack(`${name} adicionado`);
  };

  const handleDeletePurchase = (id: string) => {
    Alert.alert('Excluir compra?', 'O estoque e custo m\u00e9dio ser\u00e3o recalculados.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => { await deletePurchase(id); bump(); setSnack('Compra exclu\u00edda'); } },
    ]);
  };

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.headerRow}>
        <Text style={s.title}>Compras</Text>
        {segment === 'materials' ? (
          <Pressable onPress={() => router.push('/material/edit')}><Text style={s.addLink}>+ Matéria-prima</Text></Pressable>
        ) : null}
      </View>

      <SegmentedButtons value={segment} onValueChange={setSegment} style={s.seg}
        buttons={[{ value: 'materials', label: 'Mat\u00e9rias-primas' }, { value: 'history', label: 'Hist\u00f3rico de compras' }]} />

      {segment === 'materials' && <Searchbar placeholder="Buscar material" value={search} onChangeText={setSearch} style={s.search} inputStyle={s.searchInput} />}

      {loading ? <LoadingSkeleton rows={4} /> : segment === 'materials' ? (
        materials.length === 0 && !search ? (
          <ScrollView contentContainerStyle={s.emptyWrap}>
            <EmptyState icon="package-variant" title="Cadastre os materiais que você usa nos laços" />
            <View style={s.chips}>
              {SUGGESTIONS.map(sg => (
                <Chip key={sg.name} onPress={() => handleQuickAdd(sg.name, sg.unit)} style={s.chip} textStyle={s.chipText}>{sg.name}</Chip>
              ))}
            </View>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={s.list}>
            {materials.map(m => (
              <Pressable key={m.id} style={s.row} onPress={() => router.push(`/material/${m.id}`)}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{m.name}</Text>
                  <Text style={s.rowSub}>{m.current_stock} {m.unit} · Custo médio {formatCurrency(m.average_cost)}/{m.unit}</Text>
                </View>
                {m.min_stock > 0 && m.current_stock <= m.min_stock ? <StatusChip status="low" /> : null}
              </Pressable>
            ))}
          </ScrollView>
        )
      ) : (
        purchases.length === 0 ? (
          <EmptyState icon="receipt" title="Suas compras aparecerão aqui" buttonLabel="Registrar compra" onPress={() => router.push('/purchase/new')} />
        ) : (
          <ScrollView contentContainerStyle={s.list}>
            {purchases.map(p => (
              <Pressable key={p.id} style={s.row} onPress={() => {}} onLongPress={() => handleDeletePurchase(p.id)}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowSub}>{formatDate(p.purchase_date)}</Text>
                  <Text style={s.rowTitle}>{p.material_name}</Text>
                  <Text style={s.rowSub}>{p.quantity} {p.material_unit} × {formatCurrency(p.unit_price)} · {p.supplier_name ?? 'Sem fornecedor'}</Text>
                </View>
                <Text style={s.rowValue}>{formatCurrency(p.total_price)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )
      )}

      <FAB icon="plus" label="Nova compra" style={s.fab} onPress={() => router.push('/purchase/new')} color={Colors.text} customSize={48}
        theme={{ colors: { primaryContainer: Colors.gold, onPrimaryContainer: Colors.text } }} />
      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={2000}>{snack}</Snackbar>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text },
  addLink: { fontSize: 14, fontFamily: Fonts.bodySemiBold, color: Colors.goldDark },
  seg: { marginHorizontal: Spacing.md, marginBottom: Spacing.sm },
  search: { marginHorizontal: Spacing.md, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radii.md },
  searchInput: { fontFamily: Fonts.body, fontSize: 15 },
  list: { paddingHorizontal: Spacing.md, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border, minHeight: 64 },
  rowTitle: { fontSize: 15, fontFamily: Fonts.bodyMedium, color: Colors.text },
  rowSub: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  rowValue: { fontSize: 15, fontFamily: Fonts.bodySemiBold, color: Colors.text },
  emptyWrap: { paddingHorizontal: Spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingHorizontal: Spacing.md },
  chip: { backgroundColor: Colors.surface, borderRadius: Radii.full },
  chipText: { fontSize: 13, fontFamily: Fonts.body },
  fab: { position: 'absolute', right: Spacing.md, bottom: Spacing.lg, borderRadius: Radii.lg },
});
