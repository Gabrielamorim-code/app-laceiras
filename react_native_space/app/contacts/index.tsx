import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, Searchbar, FAB, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getAllContacts, type Contact } from '../../services/contactService';
import { getConsignmentByContact } from '../../services/outputService';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency } from '../../constants/theme';

const FILTERS = [{ k: '', l: 'Todos' }, { k: 'supplier', l: 'Fornecedores' }, { k: 'consignee', l: 'Parceiras' }];
const TYPE_LABELS: Record<string, string> = { supplier: 'Fornecedor', consignee: 'Parceira', both: 'Ambos' };

export default function ContactsList() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { version } = useData();
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState<(Contact & { pending_value?: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const c = await getAllContacts(filter || undefined, search || undefined);
      const enriched = await Promise.all(c.map(async (ct) => {
        const pv = (ct.type === 'consignee' || ct.type === 'both') ? await getConsignmentByContact(ct.id) : 0;
        return { ...ct, pending_value: pv };
      }));
      if (active) { setContacts(enriched); setLoading(false); }
    })();
    return () => { active = false; };
  }, [version, filter, search]));

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.headerRow}>
        <Pressable onPress={() => router.back()}><Text style={s.back}>← Voltar</Text></Pressable>
        <Text style={s.title}>Contatos</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow} contentContainerStyle={s.filterContent}>
        {FILTERS.map(f => (
          <Chip key={f.k} selected={filter === f.k} onPress={() => setFilter(f.k)} style={[s.chip, filter === f.k && s.chipActive]}>{f.l}</Chip>
        ))}
      </ScrollView>
      <Searchbar placeholder="Buscar contato" value={search} onChangeText={setSearch} style={s.search} inputStyle={s.searchInput} />
      {loading ? <LoadingSkeleton rows={4} /> : contacts.length === 0 ? (
        <EmptyState icon="account-group" title="Cadastre fornecedores e parceiras" buttonLabel="Novo contato" onPress={() => router.push('/contacts/edit')} />
      ) : (
        <ScrollView contentContainerStyle={s.list}>
          {contacts.map(c => (
            <Pressable key={c.id} style={s.row} onPress={() => router.push(`/contacts/edit?id=${c.id}`)}>
              <View style={s.avatar}><Text style={s.avatarText}>{c.name?.[0]?.toUpperCase()}{c.name?.[1]?.toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{c.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={s.type}>{TYPE_LABELS[c.type] ?? c.type}</Text>
                  {c.phone ? <Text style={s.phone}>{c.phone}</Text> : null}
                </View>
                {(c.pending_value ?? 0) > 0 ? <Text style={s.consig}>{formatCurrency(c.pending_value)} em consignação</Text> : null}
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <FAB icon="plus" label="Novo contato" style={s.fab} onPress={() => router.push('/contacts/edit')} color={Colors.text} customSize={48}
        theme={{ colors: { primaryContainer: Colors.gold, onPrimaryContainer: Colors.text } }} />
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: Spacing.sm },
  back: { fontSize: 16, color: Colors.goldDark, fontFamily: Fonts.bodySemiBold },
  title: { ...TypeScale.title, color: Colors.text },
  filterRow: { maxHeight: 48, marginBottom: Spacing.sm },
  filterContent: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  chip: { backgroundColor: Colors.surface, borderRadius: Radii.full },
  chipActive: { backgroundColor: Colors.gold },
  search: { marginHorizontal: Spacing.md, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radii.md },
  searchInput: { fontFamily: Fonts.body, fontSize: 15 },
  list: { paddingHorizontal: Spacing.md, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border, minHeight: 64 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#D4AF3720', alignItems: 'center', justifyContent: 'center', marginRight: Spacing.sm },
  avatarText: { fontSize: 14, fontFamily: Fonts.bodySemiBold, color: Colors.goldDark },
  name: { fontSize: 15, fontFamily: Fonts.bodyMedium, color: Colors.text },
  type: { fontSize: 12, fontFamily: Fonts.body, color: Colors.secondary },
  phone: { fontSize: 12, fontFamily: Fonts.body, color: Colors.secondary },
  consig: { fontSize: 12, fontFamily: Fonts.bodySemiBold, color: Colors.goldDark, marginTop: 2 },
  fab: { position: 'absolute', right: Spacing.md, bottom: Spacing.lg, borderRadius: Radii.lg },
});
