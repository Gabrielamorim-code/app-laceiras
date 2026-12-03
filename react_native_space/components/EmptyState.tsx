import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from 'react-native-paper';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Colors, Fonts, Spacing, Radii } from '../constants/theme';

type Props = { icon: string; title: string; subtitle?: string; buttonLabel?: string; onPress?: () => void };

export function EmptyState({ icon, title, subtitle, buttonLabel, onPress }: Props) {
  return (
    <View style={s.container}>
      <View style={s.iconWrap}>
        <MaterialDesignIcons name={icon as any} size={40} color={Colors.gold} />
      </View>
      <Text style={s.title}>{title}</Text>
      {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
      {buttonLabel && onPress ? (
        <Button mode="contained" onPress={onPress} style={s.btn} labelStyle={s.btnLabel} buttonColor={Colors.gold} textColor={Colors.text}>{buttonLabel}</Button>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: Spacing.xxl, paddingHorizontal: Spacing.lg },
  iconWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
  title: { fontSize: 17, fontFamily: Fonts.bodySemiBold, color: Colors.text, textAlign: 'center', marginBottom: Spacing.sm },
  sub: { fontSize: 14, fontFamily: Fonts.body, color: Colors.secondary, textAlign: 'center', marginBottom: Spacing.md },
  btn: { borderRadius: Radii.md, marginTop: Spacing.sm },
  btnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
