import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../constants/theme';
import { useData } from '../providers/DataProvider';
import { useSync } from '../providers/SyncProvider';
import { getSettings, saveSettings } from '../services/settingsService';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bump } = useData();
  const sync = useSync();
  const [margin, setMargin] = useState('100');
  const [labor, setLabor] = useState('15');
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState('');

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      setMargin(String(s.profit_margin_percent));
      setLabor(String(s.labor_cost_per_hour));
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await saveSettings(parseFloat(margin.replace(',', '.')) || 100, parseFloat(labor.replace(',', '.')) || 15);
    bump();
    setSaving(false);
    setSnack('Configura\u00e7\u00f5es salvas');
  };

  const exampleCost = 10;
  const m = parseFloat(margin.replace(',', '.')) || 100;
  const examplePrice = exampleCost * (1 + m / 100);

  const syncLabel = sync.status === 'not_configured' ? 'N\u00e3o configurado' : sync.status === 'synced' ? 'Sincronizado' : sync.status === 'syncing' ? 'Sincronizando...' : sync.status === 'error' ? 'Erro' : 'Offline';

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <Text style={s.title}>Configurações</Text>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.card}>
          <Text style={s.cardTitle}>Precificação</Text>
          <TextInput label="Margem de lucro (%)" value={margin} onChangeText={setMargin} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
          <TextInput label="Custo da mão de obra por hora (R$)" value={labor} onChangeText={setLabor} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
          <Text style={s.example}>Ex.: custo {formatCurrency(exampleCost)} → preço {formatCurrency(examplePrice)}</Text>
          <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving} style={s.btn} labelStyle={s.btnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Salvar</Button>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Backup na nuvem (Supabase)</Text>
          <Text style={s.syncStatus}>Status: {syncLabel}</Text>
          {sync.lastSyncedAt ? <Text style={s.syncDetail}>Última sincronização: {sync.lastSyncedAt}</Text> : null}
          <Text style={s.syncDetail}>Alterações pendentes: {sync.pendingCount}</Text>
          <Button mode="outlined" onPress={() => { sync.syncNow(); }} style={[s.btn, s.outlineBtn]} labelStyle={[s.btnLabel, { color: Colors.goldDark }]}>Sincronizar agora</Button>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Sobre</Text>
          <Text style={s.about}>Gestão de Laços v{Constants.expoConfig?.version ?? '1.0.0'}</Text>
        </View>
      </ScrollView>
      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={2000}>{snack}</Snackbar>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  card: { backgroundColor: Colors.white, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, marginBottom: Spacing.md },
  cardTitle: { ...TypeScale.subtitle, color: Colors.text, marginBottom: Spacing.sm },
  input: { marginTop: Spacing.sm, backgroundColor: Colors.white },
  example: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary, marginTop: Spacing.sm },
  btn: { borderRadius: Radii.md, height: 48, justifyContent: 'center', marginTop: Spacing.md },
  btnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
  outlineBtn: { borderColor: Colors.goldDark, borderWidth: 1.5 },
  syncStatus: { fontSize: 15, fontFamily: Fonts.bodyMedium, color: Colors.text },
  syncDetail: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary, marginTop: 2 },
  about: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary },
});
