import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { Colors, Fonts, Radii, Spacing } from '../constants/theme';

const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: '#D4AF3720', text: Colors.goldDark },
  completed: { bg: '#2E7D4F20', text: Colors.success },
  cancelled: { bg: '#8A837820', text: '#8A8378' },
  sold: { bg: '#2E7D4F20', text: Colors.success },
  returned: { bg: '#8A837820', text: '#8A8378' },
  low: { bg: '#B3261E20', text: Colors.danger },
};

const statusLabels: Record<string, string> = {
  pending: 'Pendente', completed: 'Concluída', cancelled: 'Cancelada', sold: 'Vendido', returned: 'Devolvido', low: 'Baixo',
};

export function StatusChip({ status }: { status: string }) {
  const c = statusColors[status] ?? statusColors.pending!;
  return (
    <View style={[st.chip, { backgroundColor: c.bg }]}>
      <Text style={[st.label, { color: c.text }]}>{statusLabels[status] ?? status}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  chip: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: Radii.full, alignSelf: 'flex-start' },
  label: { fontSize: 12, fontFamily: Fonts.bodySemiBold },
});
