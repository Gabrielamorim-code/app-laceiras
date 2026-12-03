import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { Colors, Fonts, Spacing } from '../constants/theme';
export default function NotFound() {
  const router = useRouter();
  return (
    <View style={s.c}>
      <Text style={s.t}>Página não encontrada</Text>
      <Button mode="contained" onPress={() => router.replace('/tabs')} 
      buttonColor={Colors.gold} textColor={Colors.text}>Voltar ao início</
      Button>
    </View>
  );
}
const s = StyleSheet.create({ c: { flex: 1, justifyContent: 'center', 
alignItems: 'center', padding: Spacing.lg }, t: { fontSize: 18, fontFamily: 
Fonts.bodySemiBold, marginBottom: Spacing.md, color: Colors.text } });