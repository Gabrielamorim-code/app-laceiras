import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors, Spacing, Radii } from '../constants/theme';

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View style={s.wrap}>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={s.row}>
          <View style={[s.bar, { width: '60%' }]} />
          <View style={[s.bar, { width: '30%', marginTop: 8 }]} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: Spacing.md },
  row: { marginBottom: Spacing.md, padding: Spacing.md, backgroundColor: Colors.surface, borderRadius: Radii.lg },
  bar: { height: 14, backgroundColor: Colors.shimmer, borderRadius: 7 },
});
