import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert, Linking } from 'react-native';
import { Text, TextInput, Button, SegmentedButtons, IconButton } from 
'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale } from '../../constants/
theme';
import { useData } from '../../providers/DataProvider';
import { getContact, saveContact, deleteContact } from '../../services/
contactService';
export default function ContactEdit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { bump } = useData();
  const isEdit = !!id;
  const [name, setName] = useState('');
  const [type, setType] = useState('supplier');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (id) {
      (async () => {