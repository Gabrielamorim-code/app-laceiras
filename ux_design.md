# Gestão de Laços — UX & App Architecture

All UI text is pt-BR. Currency is BRL, formatted with `Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})`. Dates use the `dd/MM/yyyy` format.

There is no login, no backend and no payments.

<screens>

## 1. Início (Dashboard) — `app/tabs/index.tsx`
**Purpose:** answers "how is my business today?"

**Header**
- Title "Gestão de Laços" in the display font.
- Right side has two icon buttons:
  - `account-group-outline` → push Contatos (a11y "Contatos").
  - `cog-outline` → push Configurações (a11y "Configurações").
- Under the title, a sync status pill (see Sync). Tapping it runs `syncNow()`.

**Hero card** (ivory surface, 1px gold border, radius 16)
- Label "Receita do mês".
- Large amount (display 36): the sum of `stock_outputs.total` where `status='sold'` and `output_date` is in the current month.
- Sub-line "{n} vendas · {m} acertos de consignação".

**KPI grid** (2×2 stat cards, white with hairline border, each tappable)
| Card | Value | Tap action |
|---|---|---|
| Produtos | Count of products | Catálogo tab |
| Ordens pendentes | Count of production orders with status `pending` | Produção tab |
| Estoque baixo | Count of raw materials with `current_stock <= min_stock` and `min_stock > 0`; shown in red when > 0 | Compras tab |
| Em consignação | Value: sum of `quantity*unit_price` of consignment outputs with status `pending`; caption "{qty} peças com parceiras" | Saídas tab, Consignação filter |

**Section "Alertas de estoque"**
- Up to 5 low-stock material rows.
- Each row shows: name, "{stock} {unit} (mín. {min})" and a red dot.
- Tapping a row pushes Matéria-prima detail.
- If there are no alerts, show the caption "Tudo em ordem no estoque ✓" with a check icon (Ionicons, not emoji).

**Quick actions row** (lower half, thumb zone; three equal buttons)
- "Nova compra" → push `/purchase/new`
- "Nova ordem" → push `/production/new`
- "Nova saída" → push `/output/new`

The primary button is gold-filled; the other two are gold-outline.

**First run** (no materials and no products): the KPI grid is replaced by a tinted ivory card "Primeiros passos" with a 4-step checklist. Each step shows a check once it is done, and the checklist disappears when all are complete.
1. "Defina margem e mão de obra" → push Configurações. Done when settings have been saved once (`settings.configured=1`).
2. "Cadastre suas matérias-primas" → push `/material/edit`.
3. "Crie um produto com receita" → push `/product/edit`.
4. "Registre sua primeira produção" → push `/production/new`.

**States:** a loading skeleton for the cards while the first DB query runs, and an inline error card "Não foi possível carregar os dados" with a "Tentar novamente" button.

## 2. Compras (Compras de Matéria-Prima) — `app/tabs/purchases.tsx`
**Layout**
- Segmented control at the top: "Matérias-primas" | "Histórico de compras".
- FAB "Nova compra" (gold, bottom-right) → push `/purchase/new`.

**Matérias-primas segment**
- Search field.
- FlashList of materials. Each row shows:
  - name;
  - stock "{current_stock} {unit}";
  - "Custo médio {avg}/{unit}";
  - a red "Baixo" chip when the material is low.
- Tapping a row pushes `/material/[id]`.
- A header button "+ Matéria-prima" pushes `/material/edit`.
- **Empty state:** text "Cadastre os materiais que você usa nos laços", plus a suggestion chip strip. Each chip creates the material with stock 0 in one tap:
  - Fita de gorgurão 38mm (m)
  - Fita de cetim 22mm (m)
  - Bico de pato (un)
  - Tiara de acetato (un)
  - Cola quente em bastão (un)
  - Pérolas 6mm (un)
  - Elástico de cabelo (un)
  - Strass (un)

**Histórico segment**
- FlashList of purchases, newest first.
- Each row shows date, material name, "{qty} {unit} × {unit_price}", total in bold, and supplier name (or "Sem fornecedor").
- Long-press opens a confirm dialog "Excluir compra?". Deleting reverses the stock and recomputes the average (see Business rules).
- Empty state: ghost rows plus "Suas compras aparecerão aqui" and a "Registrar compra" button.

### Nova compra — `app/purchase/new.tsx` (accepts `?materialId=`)
Form fields:
- Matéria-prima: picker with search, plus an inline option "+ Nova matéria-prima" that pushes the material form.
- Fornecedor: picker over contacts of type `supplier` or `both`. Optional, with an inline "+ Novo fornecedor".
- Quantidade (decimal, with the unit suffix).
- Preço unitário (BRL).
- Data: date picker, default today.

Live preview card:
- "Total: R$ X"
- "Novo estoque: {s} {unit}"
- "Novo custo médio: R$ Y" (shows old → new)

The "Salvar compra" button inserts the purchase, updates the material in one transaction, then pops.

Validation: quantity > 0 and price ≥ 0. Errors appear inline under the fields.

### Matéria-prima detail — `app/material/[id].tsx`
- Header shows the name and an edit icon → `/material/edit?id=`.
- Stat band: Estoque atual, Custo médio, Estoque mínimo.
- Section "Usada em": the products whose recipe uses this material.
- Section "Histórico de compras": purchases of this material.
- Button "Registrar compra" → `/purchase/new?materialId=`.
- A delete action in the overflow menu. It is blocked with the message "Material usado em receitas" if any recipe references the material.

### Material form — `app/material/edit.tsx` (accepts `?id=`)
Fields:
- Nome (required).
- Unidade: chips `m`, `cm`, `un`, `g`, `ml`.
- Estoque mínimo.
- Estoque inicial and Custo inicial por unidade: only on create, optional. When filled they set `current_stock` and `average_cost` directly.

Button: "Salvar".

## 3. Catálogo (Catálogo e Gerador de QR Code) — `app/tabs/catalog.tsx`
- 2-column grid of product cards. Each card shows:
  - a 1:1 colour tile in the product's `color`, with the product initial in Playfair white 40 and a small gold ribbon icon;
  - name;
  - SKU;
  - "Preço sugerido R$ X" (gold-dark text);
  - "Estoque: n".
- Search bar.
- FAB "Novo produto" → `/product/edit`.
- Tapping a card pushes `/product/[id]`.
- **Empty state:** an ivory hero card "Monte seu catálogo de laços", the caption "Cada produto precisa de uma receita com as matérias-primas usadas", and a gold button "Criar primeiro produto".

### Produto detail — `app/product/[id].tsx`
**QR label card** (white, gold border)
- QR code at 200px via `react-native-qrcode-svg`.
- The QR value is `products.qr_code`, the JSON string `{"app":"lacos","id":"<id>","sku":"<sku>","nome":"<name>","preco":<price>}`, regenerated when the name, SKU or price changes.
- Below the QR: name, SKU and price.
- Buttons:
  - "Imprimir etiqueta": `expo-print` with an HTML label of the QR as a PNG data URL from the QR ref `toDataURL`, plus name, SKU and price. Prints the selected number of copies from the dialog (1–50) laid out in a grid.
  - "Compartilhar": `expo-print` `printToFileAsync` → `expo-sharing`. On web it opens the print dialog.

**Custo e preço card**
- Rows: Custo de materiais (unit), Mão de obra ({h} h × R$ rate), Subtotal, Margem ({p}%).
- Total line: "Preço sugerido" (large).
- Also shows "Preço de venda praticado" (`sale_price` or "—").
- Values are computed live from the current average costs and settings.

**Receita card**
- List of recipe rows: material name, "{quantity_used} {unit}", line cost.

**Other**
- Stat band showing "Em estoque" and "Em consignação".
- Overflow menu: Editar → `/product/edit?id=`; Excluir (blocked if orders or outputs exist; offers "Arquivar" instead, which soft-deletes).

### Product form — `app/product/edit.tsx` (accepts `?id=`)
Fields:
- Nome (required).
- Descrição.
- SKU: auto-filled as `LAC-0001` (next number), editable, must be unique.
- Cor da etiqueta: 8 swatches (#D4AF37, #E8B4B8, #A7C7E7, #C3B1E1, #B5D8B0, #F4C27A, #1F1B16, #C0392B).
- Horas de mão de obra por unidade (decimal).
- Preço de venda praticado (optional).

**Receita (obrigatória) editor**
- Rows: material picker + quantity + unit + remove icon.
- Button "+ Adicionar material".

A live "Preço sugerido" preview sits at the bottom. "Salvar" is disabled until the recipe has at least one row with quantity > 0; the helper text says "A receita é obrigatória".

## 4. Produção (Ordem de Produção) — `app/tabs/production.tsx`
- Filter chips: Pendentes (default) | Concluídas | Canceladas | Todas.
- FlashList of orders. Each row shows:
  - "OP #{number}";
  - product name;
  - "{quantity} un";
  - a status chip: Pendente (gold outline), Concluída (green), Cancelada (grey);
  - created date;
  - suggested unit price.
- FAB "Nova ordem" → `/production/new`.
- Tapping a row pushes `/production/[id]`.
- Empty state: ghost rows plus "Planeje sua produção e descubra o preço ideal" with a "Criar ordem" button.

### Nova ordem — `app/production/new.tsx`
Fields:
- Produto: picker; only products with a recipe are listed.
- Quantidade (integer ≥ 1).
- Horas de mão de obra: prefilled with `labor_hours_per_unit × quantity`, editable.
- Observações.

**Live calculation card**
- Materiais: Σ(recipe.quantity_used × material.average_cost) × quantity
- Mão de obra: hours × settings.labor_cost_per_hour
- Custo total: material + labor
- Margem {p}%
- **Preço sugerido total**: custo × (1 + p/100)
- **Por unidade**: total / quantity (largest value on the card)

**Materiais necessários list**
- Each row shows needed vs. in stock.
- A row is red with "Falta {x} {unit}" when stock is insufficient.

Buttons:
- "Criar ordem": saves with status `pending` and snapshots the costs.
- "Criar e concluir": runs the Concluir rule immediately.

### Ordem detail — `app/production/[id].tsx`
- Shows the snapshot breakdown, the materials list with availability, and the status.
- When the order is pending:
  - "Concluir produção" (gold): confirm dialog, then the Concluir rule. If any material is short, show the dialog "Estoque insuficiente" listing the shortages and do not complete.
  - "Cancelar ordem" (text button).
- When completed: shows `completed_at` and "Preço sugerido aplicado ao produto".

## 5. Saídas (Controle de Saídas — Venda e Consignação) — `app/tabs/outputs.tsx`
**Segments:** "Vendas" | "Consignação".

**Vendas segment**
- Header band (ivory) showing "Vendido no mês R$ X".
- List rows: date, product, contact (or "Venda avulsa"), "{qty} × {unit_price}", total.

**Consignação segment**
- Header band showing "Em poder de terceiros: {qty} peças · R$ {value}".
- Filter chips: Pendentes | Vendidas | Devolvidas.
- Rows grouped by partner (section header = contact name + pending value). Each row shows product, qty, value and a status chip:
  - Pendente — gold
  - Vendido — green
  - Devolvido — grey

**Common**
- FAB "Nova saída" → `/output/new?type=sale` or `consignment` (from the active segment).
- Tapping a row pushes `/output/[id]`.
- Empty states:
  - Vendas: "Nenhuma venda registrada" + "Registrar venda".
  - Consignação: "Deixe laços com parceiras e acompanhe aqui" + "Registrar consignação".

### Nova saída — `app/output/new.tsx` (accepts `?type=`)
Fields:
- Type toggle: Venda direta | Consignação.
- Produto: picker showing the available `stock_quantity`.
- Quantidade: must be ≤ stock, otherwise show the inline error "Estoque disponível: n".
- Preço unitário: default `sale_price ?? suggested_price`.
- Contato:
  - Venda: optional, any contact.
  - Consignação: required; contacts of type `consignee` or `both`, with an inline "+ Nova parceira".
- Data: default today.
- Observações.

The button "Registrar saída" shows the total and pops on success.

### Saída detail — `app/output/[id].tsx`
- Shows all fields.
- For a pending consignment there are two buttons:
  - "Marcar como vendido": status `sold`, `settled_at` = now; it now counts in revenue.
  - "Registrar devolução": status `returned`, `settled_at` = now; product stock += quantity.
- "Excluir saída" (confirm) reverses the stock effect: sale or pending consignment → stock += qty; returned → no change.

## 6. Contatos (Gestão de Contatos) — `app/contacts/index.tsx`
- Pushed from the dashboard header.
- Filter chips: Todos | Fornecedores | Parceiras de consignação.
- Search field.
- List rows: initials avatar (gold-tint circle), name, type chip, phone.
- For consignees, the row also shows "R$ {pending value} em consignação" when > 0.
- Tapping a row pushes `/contacts/edit?id=`.
- FAB "Novo contato".
- Empty state: "Cadastre fornecedores e parceiras" + button.

### Contact form — `app/contacts/edit.tsx` (accepts `?id=`)
- Fields:
  - Nome (required).
  - Tipo: segmented Fornecedor | Parceira (consignação) | Ambos.
  - Telefone.
  - E-mail.
  - Cidade.
  - Observações.
- When the contact has a phone, show a "WhatsApp" icon button that runs `Linking.openURL('https://wa.me/55'+digits)`.
- Delete action in the overflow menu; it is blocked if the contact has pending consignments.

## 7. Configurações — `app/settings.tsx`
**Card "Precificação"**
- Margem de lucro (%), default 100.
- Custo da mão de obra por hora (R$), default 15.
- Example line: "Ex.: custo R$ 10,00 → preço R$ 20,00".
- "Salvar" sets `configured=1`.

**Card "Backup na nuvem (Supabase)"**
- Status: Sincronizado / Sincronizando… / Offline / Não configurado / Erro.
- Last sync time.
- Pending changes count.
- Button "Sincronizar agora".
- Button "Restaurar da nuvem": pulls all rows (confirm dialog).

**Card "Sobre"**: app version.

</screens>

<navigation>
There is no authentication: the app opens directly into the tabs. No auth guards are needed.

File structure:
```
app/_layout.tsx          // fonts, PaperProvider(theme), DB migrations (useMigrations), SyncProvider, DataProvider; shows Splash until fonts+migrations ready; renders <Stack> (headers styled from theme, slide-from-right)
app/index.tsx            // <Redirect href="/tabs" />
app/tabs/_layout.tsx     // <Tabs> with EXACTLY 5 tabs
app/tabs/index.tsx       // Início (icon view-dashboard-outline)
app/tabs/purchases.tsx   // Compras (cart-outline)
app/tabs/catalog.tsx     // Catálogo (ribbon / qrcode)
app/tabs/production.tsx  // Produção (hammer-wrench)
app/tabs/outputs.tsx     // Saídas (truck-delivery-outline)
app/purchase/new.tsx
app/material/[id].tsx
app/material/edit.tsx
app/product/[id].tsx
app/product/edit.tsx
app/production/new.tsx
app/production/[id].tsx
app/output/new.tsx
app/output/[id].tsx
app/contacts/index.tsx
app/contacts/edit.tsx
app/settings.tsx
```

Navigation behaviour:
- The `tabs/` folder contains exactly the 5 tab files. All forms and details live outside it and are pushed onto the root stack (slide from right; back arrow pops).
- Forms pop on successful save. The list screens re-query via the DataProvider change counter, so new data appears.
- Tab bar: white background, hairline top border, active tint gold-dark #8C6A12, inactive #8A8378, labels 12px.
</navigation>

<data_layer>
## Local persistence (SQLite + Drizzle)
**Libraries and setup**
- `expo-sqlite` with `drizzle-orm/expo-sqlite`, database `lacos.db`.
- Schema lives in `db/schema.ts`. Migrations are generated by `drizzle-kit` (driver `expo`) into `drizzle/`, applied with `useMigrations` in the root layout.
- `babel-plugin-inline-import` for `.sql` files, and metro `sourceExts` includes `sql`.
- On web, expo-sqlite web requires the metro COEP/COOP headers and wasm support in metro config.

**Conventions**
- IDs are text UUIDs from `expo-crypto` `randomUUID()`.
- Timestamps are ISO8601 text.
- Money and quantities are `real`.

**Sync columns on every table:**
| Column | Definition | Synced to Supabase? |
|---|---|---|
| `id` | text PK | Yes |
| `created_at` | text | Yes |
| `updated_at` | text, set on every write | Yes |
| `deleted_at` | text, nullable (soft delete; all queries filter `deleted_at IS NULL`) | Yes |
| `dirty` | integer default 1, set to 1 on every local write | **No** — local only |

Column names are snake_case so rows upsert 1:1 into Supabase.

**Tables**
1. **settings** (single row, `id='default'`, created on first launch)
   - `profit_margin_percent` real default 100
   - `labor_cost_per_hour` real default 15
   - `configured` integer default 0
2. **raw_materials**
   - `name` text not null
   - `unit` text not null (`m`|`cm`|`un`|`g`|`ml`)
   - `current_stock` real default 0
   - `average_cost` real default 0
   - `min_stock` real default 0
3. **raw_material_purchases**
   - `raw_material_id` text FK → raw_materials
   - `contact_id` text null FK → contacts
   - `quantity` real
   - `unit_price` real
   - `total_price` real
   - `purchase_date` text
   - Index on `raw_material_id`.
4. **products**
   - `name` text not null
   - `description` text null
   - `sku` text unique
   - `color` text
   - `qr_code` text unique
   - `labor_hours_per_unit` real default 0
   - `suggested_price` real default 0
   - `sale_price` real null
   - `stock_quantity` integer default 0
5. **product_recipes**
   - `product_id` FK
   - `raw_material_id` FK
   - `quantity_used` real
   - Unique (`product_id`, `raw_material_id`).
6. **production_orders**
   - `number` integer (sequential)
   - `product_id` FK
   - `quantity` integer
   - `labor_hours` real
   - `status` text (`pending`|`completed`|`cancelled`)
   - `material_cost` real
   - `labor_cost` real
   - `profit_margin_percent` real
   - `total_cost` real
   - `suggested_total_price` real
   - `suggested_unit_price` real
   - `notes` text null
   - `completed_at` text null
   - Index on `status`.
7. **contacts**
   - `name` text not null
   - `type` text (`supplier`|`consignee`|`both`)
   - `phone`, `email`, `city`, `notes`: text null
8. **stock_outputs**
   - `type` text (`sale`|`consignment`)
   - `contact_id` text null FK (required when consignment)
   - `product_id` FK
   - `quantity` integer
   - `unit_price` real
   - `total` real
   - `status` text (`sold`|`pending`|`returned`; a sale is always `sold`)
   - `output_date` text
   - `settled_at` text null
   - `notes` text null
   - Indexes on (`type`, `status`) and `contact_id`.

## Business rules (`services/*.ts`)
Every multi-row operation runs in a single `db.transaction`.

**Purchase**
- newAvg = (stock × avg + qty × price) / (stock + qty); if stock ≤ 0 then newAvg = price.
- stock += qty.

**Delete purchase**
- stock −= qty.
- Recompute avg from the remaining purchases. If none remain, keep the current avg.

**Suggested price**
- unitMaterialCost = Σ recipe.quantity_used × material.average_cost
- Order materialCost = unitMaterialCost × qty
- laborCost = labor_hours × labor_cost_per_hour
- total_cost = material + labor
- suggested_total_price = total_cost × (1 + margin/100)
- suggested_unit_price = suggested_total_price / qty

**Concluir ordem**
1. Verify each material: stock ≥ quantity_used × qty, otherwise abort and return the shortages.
2. Deduct the materials.
3. Recompute the snapshot with current costs.
4. product.stock_quantity += qty.
5. product.suggested_price = suggested_unit_price, and regenerate qr_code.
6. status = `completed`, completed_at = now.

**Output (create)**
- product.stock_quantity −= qty.
- total = qty × unit_price.

**Consignment settlement**
- Returned → stock += qty.
- Sold → no stock change.

**KPIs**
- Revenue = Σ total where status = `sold`.
- Consignment value = Σ total where type = `consignment` and status = `pending`.

A `DataProvider` context exposes a `version` counter, bumped after every write. Screens re-run their queries with `useFocusEffect` + `version`.

## Supabase sync (`lib/supabase.ts`, `sync/SyncProvider.tsx`)
**Configuration**
- `config/supabase.ts` exports `SUPABASE_URL` and `SUPABASE_ANON_KEY` as literal string constants in code; they are left empty until the artisan fills them. No `.env` and no service_role key.
- If they are empty, the sync status is "Não configurado" and the app works fully offline.
- Client: `createClient(url, key, {auth:{persistSession:false}})`.

**Connectivity:** `@react-native-community/netinfo`.

**Push**
- Triggers: on app start, on reconnect, 2 s after any write (debounced), and on "Sincronizar agora".
- For each table, in FK order (settings, contacts, raw_materials, raw_material_purchases, products, product_recipes, production_orders, stock_outputs):
  - select rows with `dirty=1`;
  - `upsert` them without the `dirty` column, `onConflict:'id'`;
  - on success set `dirty=0` for rows whose `updated_at` is unchanged.

**Pull**
- `select * where updated_at > lastPulledAt` (stored in a local `sync_meta` key-value table) per table.
- Apply each row when remote `updated_at` > local `updated_at` (last-write-wins), writing it with `dirty=0`.

**Realtime**
- One channel `supabase.channel('lacos')` with `postgres_changes` on `schema public` for all 8 tables.
- Each INSERT/UPDATE payload is applied with the same last-write-wins rule, then the DataProvider version is bumped.
- Reconnect on app foreground (AppState).

**Status values exposed by SyncProvider:** `status`, `lastSyncedAt`, `pendingCount`, `syncNow()`, `restoreFromCloud()`.

**Supabase setup** (shown to the artisan as setup steps; no email features, so no URL configuration is needed):
1. In the Supabase SQL editor, create the 8 tables with the same column names. Types: text `id` primary key, numeric/real for numbers, integer for counts, text/timestamptz for dates; no `dirty` column.
2. Add each table to the `supabase_realtime` publication.
3. Enable RLS with a policy allowing the `anon` role to select, insert and update. This is a single-user tool, so anyone holding the anon key can read the data. Keep the key private.
4. Paste the project URL and anon key into `config/supabase.ts`.
</data_layer>

<design_direction>
**Audience and moment**
- A Brazilian home artisan making hair bows, using the app at her craft table between batches or right after a fair or a delivery to a partner store.
- The feeling is premium, delicate and trustworthy, like a boutique ledger.

**First screen:** Início.
- The month's revenue is the largest element.
- The 4 KPI cards are visible without scrolling on 360×640.
- The three quick actions sit in the lower half.

**First-run content**
- Dashboard: the "Primeiros passos" checklist.
- Compras: one-tap material suggestion chips.
- Production, catalog, outputs and history: ghost rows with an inviting call to action.

**References**
- Shopify POS: clean light commerce density and stat cards.
- Tiffany/boutique receipts: white space and gold hairlines.
- Nubank's light screens: one big number on top, simple lists.

**Appearance:** light only. `app.json` sets `userInterfaceStyle: "light"`. White and gold were explicitly requested by the user and are binding.

**Palette**
| Role | Hex | Use |
|---|---|---|
| background | #FFFFFF | All screens |
| surface | #FBF7EC | Ivory: hero, header bands, tinted cards |
| border | #EADFC2 | Hairlines |
| text | #1F1B16 | Primary text |
| secondary | #6B6358 | Secondary text |
| brand gold | #D4AF37 | Fills, borders, icons, FAB; text on gold is #1F1B16 |
| gold-dark | #8C6A12 | Gold-coloured text, links, active tab; meets 4.5:1 on white |
| success | #2E7D4F | Positive states |
| danger | #B3261E | Low stock, errors |

**Typography**
- Display: Playfair Display 600/700 via `@expo-google-fonts/playfair-display`.
- Body: Inter 400/500/600 via `@expo-google-fonts/inter`.
- Scale:
  - display 36/42 (money hero; amounts up to R$ 999.999,99 fit 360 px with 24 px padding)
  - title 22
  - subtitle 17 (Inter 600)
  - body 15
  - caption 12 (uppercase letter-spacing 0.6 for labels)
- Money values use tabular numbers.

**Shape and depth**
- Radius 16 for cards, 12 for inputs and buttons, 999 for chips.
- No heavy shadows: 1px #EADFC2 hairline borders; the hero card has a 1px #D4AF37 border.
- Spacing on an 8pt grid; screen padding 16.

**Imagery:** no photos. Handmade products appear as colour tiles with the initial and a ribbon icon; the owner's own photos are not part of this scope. Icons are MaterialCommunityIcons throughout; no emoji.

**Components**
- Primary button: gold fill #D4AF37, dark text, height 48, Inter 600.
- Secondary button: 1.5px gold-dark outline.
- Text button: gold-dark.
- Pressed buttons scale to 0.97 and darken.
- List rows: 64px with a hairline divider; the trailing value is right-aligned in Inter 600.
- Chips: status-coloured tint backgrounds at 12% opacity with coloured text.
- Inputs: react-native-paper outlined, outline #EADFC2, focus #D4AF37, label in pt-BR, BRL fields with an "R$" prefix and decimal comma.
- Loading: shimmer skeletons in #F4EEDC.
- Error: card with a danger icon, message and "Tentar novamente".
- Empty: icon in a gold-tint circle, title, one gold button.
- Snackbars confirm saves ("Compra registrada").

**Theme file:** `constants/theme.ts` holds the colours, fonts, type scale, spacing, radii and shared styles, wired into the react-native-paper MD3 light theme. Screens use only the theme.
</design_direction>

<animation_and_motion>
- Stack screens slide from the right.
- Buttons give a press scale response.
- KPI numbers fade in.
- `expo-haptics` success feedback only fires on completing a production order and on settling a consignment (skipped on web).
- Reduced motion is respected via `AccessibilityInfo`.
</animation_and_motion>

<accessibility>
- Touch targets are 44pt or larger.
- All icon buttons have pt-BR `accessibilityLabel`s.
- Gold is never used for body text on white (gold-dark is used instead).
- Long lists use @shopify/flash-list.
</accessibility>