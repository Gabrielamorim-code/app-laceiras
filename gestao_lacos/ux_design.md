# Gestão de Laços — UX & App Architecture
All UI text is pt-BR. Currency is BRL, formatted with `Intl.NumberFormat
('pt-BR',{style:'currency',currency:'BRL'})`. Dates use the `dd/MM/yyyy` 
format.
There is no login, no backend and no payments.
<screens>
## 1. Início (Dashboard) — `app/tabs/index.tsx`
**Purpose:** answers "how is my business today?"
**Header**
- Title "Gestão de Laços" in the display font.
- Right side has two icon buttons:
  - `account-group-outline` → push Contatos (a11y "Contatos").
  - `cog-outline` → push Configurações (a11y "Configurações").
- Under the title, a sync status pill (see Sync). Tapping it runs `syncNow()
`.
**Hero card** (ivory surface, 1px gold border, radius 16)
- Label "Receita do mês".
- Large amount (display 36): the sum of `stock_outputs.total` where 
`status='sold'` and `output_date` is in the current month.
- Sub-line "{n} vendas · {m} acertos de consignação".
**KPI grid** (2×2 stat cards, white with hairline border, each tappable)
| Card | Value | Tap action |
|---|---|---|