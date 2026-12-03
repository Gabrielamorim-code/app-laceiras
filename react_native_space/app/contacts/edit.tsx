import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert, Linking } from 'react-native';
import { Text, TextInput, Button, SegmentedButtons, IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getContact, saveContact, deleteContact } from '../../services/contactService';

export default function ContactEdit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { bump } = useData();
  const isEdit = !!id;
  const [name, setName] = useState('');
  const [type, setType] = useState('supplier');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      (async () => {
        const c = await getContact(id);
        if (c) { setName(c.name); setType(c.type); setPhone(c.phone ?? ''); setEmail(c.email ?? ''); setCity(c.city ?? ''); setNotes(c.notes ?? ''); }
      })();
    }
  }, [id]);

  const handleSave = async () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Nome obrigat\u00f3rio';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await saveContact({ id: id || undefined, name: name.trim(), type, phone: phone || undefined, email: email || undefined, city: city || undefined, notes: notes || undefined });
      bump(); router.back();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = () => {
    Alert.alert('Excluir contato?', '', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        const r = await deleteContact(id);
        if (!r.ok) { Alert.alert('N\u00e3o \u00e9 poss\u00edvel excluir', r.reason ?? ''); return; }
        bump(); router.back();
      } },
    ]);
  };

  const openWhatsApp = () => {
    const digits = phone.replace(/\D/g, '');
    if (digits) Linking.openURL(`https://wa.me/55${digits}`);
  };

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <Text style={s.title}>{isEdit ? 'Editar contato' : 'Novo contato'}</Text>
        {isEdit && phone ? <IconButton icon="whatsapp" onPress={openWhatsApp} iconColor="#25D366" accessibilityLabel="WhatsApp" /> : null}
      </View>
      <ScrollView contentContainerStyle={s.form}>
        <TextInput label="Nome" value={name} onChangeText={setName} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} error={!!errors.name} />
        {errors.name ? <Text style={s.error}>{errors.name}</Text> : null}

        <Text style={s.label}>Tipo</Text>
        <SegmentedButtons value={type} onValueChange={setType}
          buttons={[{ value: 'supplier', label: 'Fornecedor' }, { value: 'consignee', label: 'Parceira' }, { value: 'both', label: 'Ambos' }]} />

        <TextInput label="Telefone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
        <TextInput label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
        <TextInput label="Cidade" value={city} onChangeText={setCity} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
        <TextInput label="Observações" value={notes} onChangeText={setNotes} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} multiline />

        <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving} style={s.saveBtn} labelStyle={s.saveBtnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Salvar</Button>
        {isEdit && <Button mode="text" onPress={handleDelete} textColor={Colors.danger} style={{ marginTop: Spacing.sm }}>Excluir contato</Button>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text, flex: 1 },
  form: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  label: { ...TypeScale.caption, color: Colors.secondary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  input: { marginTop: Spacing.sm, backgroundColor: Colors.white },
  error: { fontSize: 12, color: Colors.danger, marginTop: 2 },
  saveBtn: { marginTop: Spacing.lg, borderRadius: Radii.md, height: 48, justifyContent: 'center' },
  saveBtnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
