import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text, TextInput, Button, IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Fonts, Spacing, Radii, TypeScale, formatCurrency } from '../../constants/theme';
import { useData } from '../../providers/DataProvider';
import { getProduct, getRecipe, getNextSku, saveProduct, computeSuggestedPrice } from '../../services/productService';
import { getAllMaterials, type Material } from '../../services/materialService';

const COLORS = ['#D4AF37', '#E8B4B8', '#A7C7E7', '#C3B1E1', '#B5D8B0', '#F4C27A', '#1F1B16', '#C0392B'];

type RecipeEntry = { raw_material_id: string; quantity_used: string };

export default function ProductEdit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { bump } = useData();
  const isEdit = !!id;
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [sku, setSku] = useState('');
  const [color, setColor] = useState(COLORS[0]!);
  const [laborHours, setLaborHours] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [recipe, setRecipe] = useState<RecipeEntry[]>([{ raw_material_id: '', quantity_used: '' }]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [suggestedPrice, setSuggestedPrice] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const mats = await getAllMaterials();
      setMaterials(mats);
      if (id) {
        const p = await getProduct(id);
        if (p) {
          setName(p.name); setDesc(p.description ?? ''); setSku(p.sku ?? ''); setColor(p.color ?? COLORS[0]!);
          setLaborHours(String(p.labor_hours_per_unit)); setSalePrice(p.sale_price ? String(p.sale_price) : '');
        }
        const r = await getRecipe(id);
        if (r.length) setRecipe(r.map(x => ({ raw_material_id: x.raw_material_id, quantity_used: String(x.quantity_used) })));
      } else {
        const nextSku = await getNextSku();
        setSku(nextSku);
      }
    })();
  }, [id]);

  useEffect(() => {
    const recipeData = recipe.filter(r => r.raw_material_id && parseFloat(r.quantity_used) > 0).map(r => ({ raw_material_id: r.raw_material_id, quantity_used: parseFloat(r.quantity_used) || 0 }));
    if (recipeData.length > 0) {
      computeSuggestedPrice(recipeData, parseFloat(laborHours.replace(',', '.')) || 0).then(r => setSuggestedPrice(r.suggestedPrice));
    } else { setSuggestedPrice(0); }
  }, [recipe, laborHours]);

  const handleSave = async () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Nome obrigat\u00f3rio';
    const validRecipe = recipe.filter(r => r.raw_material_id && parseFloat(r.quantity_used) > 0);
    if (!validRecipe.length) e.recipe = 'A receita \u00e9 obrigat\u00f3ria';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await saveProduct({ id: id || undefined, name: name.trim(), description: desc || undefined, sku, color, labor_hours_per_unit: parseFloat(laborHours.replace(',', '.')) || 0, sale_price: salePrice ? parseFloat(salePrice.replace(',', '.')) : undefined, recipe: validRecipe.map(r => ({ raw_material_id: r.raw_material_id, quantity_used: parseFloat(r.quantity_used) })) });
      bump(); router.back();
    } catch {} finally { setSaving(false); }
  };

  return (
    <View style={[s.c, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <Button icon="arrow-left" onPress={() => router.back()} textColor={Colors.text}>Voltar</Button>
        <Text style={s.title}>{isEdit ? 'Editar produto' : 'Novo produto'}</Text>
      </View>
      <ScrollView contentContainerStyle={s.form}>
        <TextInput label="Nome" value={name} onChangeText={setName} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} error={!!errors.name} />
        {errors.name ? <Text style={s.error}>{errors.name}</Text> : null}
        <TextInput label="Descrição" value={desc} onChangeText={setDesc} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} multiline />
        <TextInput label="SKU" value={sku} onChangeText={setSku} mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />

        <Text style={s.label}>Cor da etiqueta</Text>
        <View style={s.swatches}>
          {COLORS.map(c => (
            <Pressable key={c} onPress={() => setColor(c)} style={[s.swatch, { backgroundColor: c }, color === c && s.swatchActive]} />
          ))}
        </View>

        <TextInput label="Horas de mão de obra por unidade" value={laborHours} onChangeText={setLaborHours} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />
        <TextInput label="Preço de venda praticado (opcional)" value={salePrice} onChangeText={setSalePrice} keyboardType="decimal-pad" mode="outlined" style={s.input} outlineColor={Colors.border} activeOutlineColor={Colors.gold} />

        <Text style={s.sectionTitle}>Receita (obrigatória)</Text>
        {errors.recipe ? <Text style={s.error}>{errors.recipe}</Text> : null}
        {recipe.map((r, i) => (
          <View key={i} style={s.recipeRow}>
            <View style={s.recipePickerWrap}>
              {materials.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {materials.map(m => (
                    <Pressable key={m.id} onPress={() => { const nr = [...recipe]; nr[i] = { ...nr[i]!, raw_material_id: m.id, quantity_used: nr[i]!.quantity_used }; setRecipe(nr); }}
                      style={[s.matChip, r.raw_material_id === m.id && s.matChipActive]}>
                      <Text style={[s.matChipText, r.raw_material_id === m.id && { color: Colors.text }]}>{m.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : <Text style={s.noMats}>Cadastre matérias-primas primeiro</Text>}
            </View>
            <TextInput label="Qtd" value={r.quantity_used} onChangeText={v => { const nr = [...recipe]; nr[i] = { ...nr[i]!, quantity_used: v, raw_material_id: nr[i]!.raw_material_id }; setRecipe(nr); }} keyboardType="decimal-pad" mode="outlined" style={s.qtyInput} outlineColor={Colors.border} activeOutlineColor={Colors.gold} dense />
            {recipe.length > 1 && <IconButton icon="close" size={20} onPress={() => setRecipe(recipe.filter((_, j) => j !== i))} iconColor={Colors.danger} />}
          </View>
        ))}
        <Button icon="plus" onPress={() => setRecipe([...recipe, { raw_material_id: '', quantity_used: '' }])} textColor={Colors.goldDark}>Adicionar material</Button>

        <View style={s.preview}>
          <Text style={s.previewLabel}>Preço sugerido</Text>
          <Text style={s.previewPrice}>{formatCurrency(suggestedPrice)}</Text>
        </View>

        <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving} style={s.saveBtn} labelStyle={s.saveBtnLabel} buttonColor={Colors.gold} textColor={Colors.text}>Salvar</Button>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm },
  title: { ...TypeScale.title, color: Colors.text },
  form: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  label: { ...TypeScale.caption, color: Colors.secondary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  input: { marginTop: Spacing.sm, backgroundColor: Colors.white },
  error: { fontSize: 12, color: Colors.danger, marginTop: 2 },
  swatches: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  swatch: { width: 36, height: 36, borderRadius: 18 },
  swatchActive: { borderWidth: 3, borderColor: Colors.text },
  sectionTitle: { ...TypeScale.subtitle, color: Colors.text, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  recipeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  recipePickerWrap: { flex: 1, marginRight: Spacing.sm },
  matChip: { paddingHorizontal: Spacing.sm, paddingVertical: 6, borderRadius: Radii.full, backgroundColor: Colors.surface, marginRight: Spacing.xs },
  matChipActive: { backgroundColor: Colors.gold },
  matChipText: { fontSize: 13, fontFamily: Fonts.body, color: Colors.secondary },
  noMats: { fontSize: 13, fontFamily: Fonts.body, color: Colors.danger },
  qtyInput: { width: 80, backgroundColor: Colors.white },
  preview: { backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: Spacing.md, marginTop: Spacing.md, alignItems: 'center' },
  previewLabel: { ...TypeScale.caption, color: Colors.secondary },
  previewPrice: { fontSize: 28, fontFamily: Fonts.display, color: Colors.goldDark, marginTop: 4 },
  saveBtn: { marginTop: Spacing.lg, borderRadius: Radii.md, height: 48, justifyContent: 'center' },
  saveBtnLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 15 },
});
