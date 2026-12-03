import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, useWindowDimensions } from 'react-native';
import { Text, Searchbar, FAB } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllProducts, type Product } from '../../services/productService';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';

export default function CatalogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const { width } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const p = await getAllProducts(search);
        if (active) setProducts(p);
      } catch {} finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [version, search]));

  const cardWidth = (width - Spacing.md * 3) / 2;

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <Text style={st.title}>Catálogo</Text>
      <Searchbar placeholder="Buscar produto" value={search} onChangeText={setSearch} style={st.search} inputStyle={st.searchInput} />
      {loading ? <LoadingSkeleton rows={4} /> : products.length === 0 && !search ? (
        <EmptyState icon="ribbon" title="Monte seu catálogo de laços" subtitle="Cada produto precisa de uma receita com as matérias-primas usadas" buttonLabel="Criar primeiro produto" onPress={() => router.push('/product/edit')} />
      ) : (
        <ScrollView contentContainerStyle={st.grid}>
          {products.map(p => (
            <Pressable key={p.id} style={[st.card, { width: cardWidth }]} onPress={() => router.push(`/product/${p.id}`)}>
              <View style={[st.tile, { backgroundColor: p.color ?? Colors.gold }]}> 
                <Text style={st.tileInitial}>{p.name?.[0]?.toUpperCase() ?? '?'}</Text>
                <MaterialDesignIcons name="ribbon" size={16} color={Colors.gold} style={st.ribbonIcon} />
              </View>
              <Text style={st.cardName} numberOfLines={1}>{p.name}</Text>
              <Text style={st.cardSku}>{p.sku}</Text>
              <Text style={st.cardPrice}>Preço sugerido {formatCurrency(p.suggested_price)}</Text>
              <Text style={st.cardStock}>Estoque: {p.stock_quantity}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <FAB icon="plus" label="Novo produto" style={st.fab} onPress={() => router.push('/product/edit')} color={Colors.text} customSize={48}
        theme={{ colors: { primaryContainer: Colors.gold, onPrimaryContainer: Colors.text } }} />
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { ...TypeScale.title, color: Colors.text, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  search: { marginHorizontal: Spacing.md, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radii.md },
  searchInput: { fontFamily: Fonts.body, fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.md, gap: Spacing.sm, paddingBottom: 100 },
  card: { backgroundColor: Colors.white, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', marginBottom: Spacing.sm },
  tile: { width: '100%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  tileInitial: { fontSize: 40, fontFamily: Fonts.display, color: Colors.white },
  ribbonIcon: { position: 'absolute', bottom: 8, right: 8 },
  cardName: { fontSize: 15, fontFamily: Fonts.bodyMedium, color: Colors.text, paddingHorizontal: Spacing.sm, paddingTop: Spacing.sm },
  cardSku: { fontSize: 12, fontFamily: Fonts.body, color: Colors.secondary, paddingHorizontal: Spacing.sm },
  cardPrice: { fontSize: 13, fontFamily: Fonts.bodySemiBold, color: Colors.goldDark, paddingHorizontal: Spacing.sm, paddingTop: 2 },
  cardStock: { fontSize: 12, fontFamily: Fonts.body, color: Colors.secondary, paddingHorizontal: Spacing.sm, paddingBottom: Spacing.sm },
  fab: { position: 'absolute', right: Spacing.md, bottom: Spacing.lg, borderRadius: Radii.lg },
});
