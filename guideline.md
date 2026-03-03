# Frontend Guideline — Personal Finance & Investment App

> Desain: **Clean Neumorphism + Gradient**
> Prinsip: Minimal, Trustworthy, Modern, Accessible

---

## 1. Tech Stack

| Layer | Library / Tool | Alasan |
|-------|---------------|--------|
| Framework | **Next.js 14** (App Router) + TypeScript | SSR/SSG support, routing terintegrasi, ekosistem terlengkap |
| Styling | **Tailwind CSS v4** + custom CSS variables | Utility-first, mudah extend untuk neumorphism |
| Animasi | **Framer Motion** | Smooth micro-interaction, gesture support |
| State Server | **TanStack Query v5** (React Query) | Cache, refetch, loading/error state otomatis |
| State Global | **Zustand** | Lightweight, simple, untuk auth state & UI state |
| Form | **React Hook Form** + **Zod** | Performant, type-safe validation |
| Chart | **Recharts** | Customizable, SVG-based, cocok untuk finance data |
| Icons | **Lucide React** | Clean outline icons, size-consistent |
| HTTP Client | **Axios** | Interceptor untuk auth header & error handling |
| Notifications | **React Hot Toast** | Minimal, non-intrusive toast |
| Date | **date-fns** | Tree-shakeable, no moment.js bloat |
| Number Format | **Intl.NumberFormat** (native) | Format IDR/USD tanpa library tambahan |

### Struktur Folder

```
src/
├── app/                        # Next.js App Router
│   ├── (auth)/                 # Group: login, register
│   ├── (dashboard)/            # Group: semua halaman authenticated
│   │   ├── dashboard/
│   │   ├── transactions/
│   │   ├── accounts/
│   │   ├── budget/
│   │   ├── bills/
│   │   ├── recurring/
│   │   ├── reports/
│   │   ├── investments/
│   │   │   ├── assets/
│   │   │   ├── transactions/
│   │   │   ├── portfolio/
│   │   │   └── watchlist/
│   │   ├── debts/
│   │   └── settings/
│   └── layout.tsx
├── components/
│   ├── ui/                     # Atom components (Button, Input, Card, Badge, etc.)
│   ├── layout/                 # Sidebar, Navbar, PageHeader
│   ├── charts/                 # AreaChart, BarChart, DonutChart
│   └── modules/                # Feature-specific (TransactionItem, BudgetBar, etc.)
├── hooks/                      # Custom hooks (useAccounts, useTransactions, etc.)
├── services/                   # API calls per modul
├── stores/                     # Zustand stores
├── types/                      # TypeScript interfaces
├── lib/                        # axios instance, formatters, utils
└── styles/                     # globals.css (CSS variables)
```

---

## 2. Design System — Color Palette

### 2.1 Base (Neumorphism Foundation)

Neumorphism membutuhkan background yang **konsisten dan tidak terlalu terang/gelap**. Semua elemen menggunakan warna dasar yang sama dengan variasi shadow.

| Token | Hex | Keterangan |
|-------|-----|-----------|
| `--bg-base` | `#E4EAF0` | Background utama seluruh halaman |
| `--bg-surface` | `#EDF1F7` | Permukaan card, panel, modal |
| `--bg-sunken` | `#D8DEE6` | Area yang terkesan "masuk ke dalam" |
| `--shadow-dark` | `#BDC3CA` | Shadow gelap (arah kiri-atas) |
| `--shadow-light` | `#FFFFFF` | Shadow terang (arah kanan-bawah) |

### 2.2 Primary Gradient — Indigo → Violet

Digunakan untuk: tombol utama, active state, header aksen, progress bar.

| Token | Hex | |
|-------|-----|-|
| `--primary-from` | `#6366F1` | Indigo 500 |
| `--primary-to` | `#8B5CF6` | Violet 500 |
| `--primary-gradient` | `linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)` | |
| `--primary-text` | `#FFFFFF` | Teks di atas gradient |
| `--primary-hover-from` | `#4F46E5` | Indigo 600 (hover) |
| `--primary-hover-to` | `#7C3AED` | Violet 600 (hover) |

### 2.3 Secondary Gradient — Cyan → Blue

Digunakan untuk: label investasi, badge, chart line sekunder.

| Token | Hex | |
|-------|-----|-|
| `--secondary-from` | `#06B6D4` | Cyan 500 |
| `--secondary-to` | `#3B82F6` | Blue 500 |
| `--secondary-gradient` | `linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)` | |

### 2.4 Success — Emerald (Income / Positif)

Digunakan untuk: income transaction, positive P&L, budget aman.

| Token | Hex | |
|-------|-----|-|
| `--success-from` | `#10B981` | Emerald 500 |
| `--success-to` | `#059669` | Emerald 600 |
| `--success-gradient` | `linear-gradient(135deg, #10B981 0%, #059669 100%)` | |
| `--success-soft` | `#D1FAE5` | Background soft untuk badge |
| `--success-text` | `#065F46` | Teks pada background soft |

### 2.5 Danger — Rose (Expense / Negatif)

Digunakan untuk: expense transaction, negative P&L, budget terlampaui.

| Token | Hex | |
|-------|-----|-|
| `--danger-from` | `#F43F5E` | Rose 500 |
| `--danger-to` | `#E11D48` | Rose 600 |
| `--danger-gradient` | `linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)` | |
| `--danger-soft` | `#FFE4E6` | Background soft untuk badge |
| `--danger-text` | `#9F1239` | Teks pada background soft |

### 2.6 Warning — Amber (Bills / Pending)

Digunakan untuk: tagihan jatuh tempo, peringatan budget hampir habis.

| Token | Hex | |
|-------|-----|-|
| `--warning-from` | `#F59E0B` | Amber 500 |
| `--warning-to` | `#D97706` | Amber 600 |
| `--warning-gradient` | `linear-gradient(135deg, #F59E0B 0%, #D97706 100%)` | |
| `--warning-soft` | `#FEF3C7` | Background soft untuk badge |
| `--warning-text` | `#92400E` | Teks pada background soft |

### 2.7 Info — Sky (Transfer / Investasi)

Digunakan untuk: transfer transaction, label investasi neutral.

| Token | Hex | |
|-------|-----|-|
| `--info-from` | `#0EA5E9` | Sky 500 |
| `--info-to` | `#0284C7` | Sky 600 |
| `--info-gradient` | `linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)` | |
| `--info-soft` | `#E0F2FE` | Background soft |
| `--info-text` | `#075985` | Teks pada background soft |

### 2.8 Text & Border

| Token | Hex | Penggunaan |
|-------|-----|-----------|
| `--text-primary` | `#2D3748` | Heading, angka utama |
| `--text-secondary` | `#718096` | Label, deskripsi |
| `--text-muted` | `#A0AEC0` | Placeholder, hint |
| `--text-disabled` | `#CBD5E0` | Elemen disabled |
| `--border-base` | `rgba(0,0,0,0.06)` | Divider, border tipis |

---

## 3. Neumorphism Shadow System

Neumorphism bekerja dengan dua shadow berlawanan arah: satu gelap (simulasi bayangan) dan satu terang (simulasi cahaya). Arah cahaya diasumsikan dari **kiri atas**.

### 3.1 Shadow Tokens

```css
/* Raised — elemen "menonjol" keluar (default card) */
--shadow-raised:
  6px 6px 14px var(--shadow-dark),
  -6px -6px 14px var(--shadow-light);

/* Raised Hover — lebih menonjol saat hover */
--shadow-raised-hover:
  10px 10px 20px var(--shadow-dark),
  -10px -10px 20px var(--shadow-light);

/* Pressed — elemen "tertekan" ke dalam (active/clicked) */
--shadow-pressed:
  inset 4px 4px 10px var(--shadow-dark),
  inset -4px -4px 10px var(--shadow-light);

/* Sunken — area input, slot data */
--shadow-sunken:
  inset 3px 3px 7px var(--shadow-dark),
  inset -3px -3px 7px var(--shadow-light);

/* Flat — elemen di atas card, minimal shadow */
--shadow-flat:
  3px 3px 6px var(--shadow-dark),
  -3px -3px 6px var(--shadow-light);

/* Floating — modal, dropdown, tooltip */
--shadow-floating:
  14px 14px 28px var(--shadow-dark),
  -6px -6px 16px var(--shadow-light);
```

### 3.2 Aturan Penggunaan Shadow

| Komponen | Shadow |
|----------|--------|
| Card / Panel utama | `--shadow-raised` |
| Card saat hover | `--shadow-raised-hover` |
| Tombol (default) | `--shadow-raised` |
| Tombol (pressed/active) | `--shadow-pressed` |
| Input field | `--shadow-sunken` |
| Sidebar item aktif | `--shadow-pressed` + gradient bg |
| Modal / Dropdown | `--shadow-floating` |
| Stat mini card | `--shadow-flat` |

### 3.3 Radius

| Token | Value | Penggunaan |
|-------|-------|-----------|
| `--radius-sm` | `8px` | Badge, tag, chip |
| `--radius-md` | `12px` | Button, input, small card |
| `--radius-lg` | `16px` | Card utama, panel |
| `--radius-xl` | `20px` | Modal, sidebar panel |
| `--radius-full` | `9999px` | Avatar, toggle, pill badge |

---

## 4. Typography

**Font Family:** `Plus Jakarta Sans` (dari Google Fonts)
Fallback: `Inter`, `system-ui`, `sans-serif`

```css
--font-display: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', 'Fira Code', monospace; /* untuk angka keuangan */
```

### Font Scale

| Token | Size | Weight | Line Height | Penggunaan |
|-------|------|--------|-------------|-----------|
| `--text-xs` | 11px | 400 | 1.4 | Hint, caption kecil |
| `--text-sm` | 12px | 400/500 | 1.5 | Label, badge text |
| `--text-base` | 14px | 400 | 1.6 | Body teks, deskripsi |
| `--text-md` | 15px | 500 | 1.5 | Sub-heading, label penting |
| `--text-lg` | 16px | 600 | 1.4 | Card title, section title |
| `--text-xl` | 18px | 700 | 1.3 | Page section heading |
| `--text-2xl` | 22px | 700 | 1.2 | Dashboard stat angka |
| `--text-3xl` | 28px | 800 | 1.1 | Saldo utama / net worth |
| `--text-4xl` | 36px | 800 | 1.0 | Hero angka |

### Aturan Angka Keuangan

- Semua nilai **uang dan angka investasi** wajib menggunakan font mono (`--font-mono`) agar digit sejajar
- Format IDR: `Rp 10.000.000` — gunakan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' })`
- Format USD: `$1,505.00` — gunakan `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`
- Nilai positif: warna `--success-from`, nilai negatif: warna `--danger-from`

---

## 5. Spacing & Layout

**Base unit: 4px**

| Token | Value | |
|-------|-------|-|
| `--space-1` | 4px | |
| `--space-2` | 8px | |
| `--space-3` | 12px | |
| `--space-4` | 16px | padding card standar |
| `--space-5` | 20px | |
| `--space-6` | 24px | gap antar section |
| `--space-8` | 32px | padding halaman |
| `--space-10` | 40px | |
| `--space-12` | 48px | |

**Layout:**
- Sidebar: lebar **240px** (collapsed: **72px**)
- Content area: `calc(100vw - 240px)`
- Max content width: **1280px**
- Grid columns: 12-column (Tailwind default)
- Breakpoints: `sm:640px`, `md:768px`, `lg:1024px`, `xl:1280px`

---

## 6. Komponen UI Utama

### 6.1 Button

```
Variant:
- primary    → gradient (--primary-gradient), teks putih, shadow-raised
- secondary  → bg surface, shadow-raised
- ghost      → no bg, no shadow, hover: shadow-flat
- danger     → gradient (--danger-gradient), teks putih
- icon       → circular, shadow-raised/pressed

Size:
- sm  → h-8, px-3, text-sm
- md  → h-10, px-5, text-base (default)
- lg  → h-12, px-7, text-lg
```

Interaksi:
- Hover: shadow naik (`--shadow-raised-hover`), sedikit scale-up (`scale(1.02)`)
- Active/Press: shadow turun (`--shadow-pressed`), scale turun (`scale(0.98)`)
- Disabled: opacity 50%, no pointer-events

### 6.2 Input / Form Field

```
- Background: --bg-base
- Shadow: --shadow-sunken (terkesan "masuk")
- Border: none (neumorphism tidak pakai border)
- Focus: outline gradient 2px (primary color)
- Radius: --radius-md
```

### 6.3 Card

```
- Background: --bg-surface
- Shadow: --shadow-raised
- Radius: --radius-lg
- Padding: --space-6 (24px)
- Hover (clickable card): --shadow-raised-hover + transition 200ms
```

### 6.4 Stat Card (Dashboard)

```
- Icon container: circular, gradient background, shadow-raised
- Nilai angka: --text-3xl, font-mono, bold
- Label: --text-sm, text-secondary
- Delta (perubahan %): badge success/danger
```

### 6.5 Sidebar

```
- Background: --bg-surface
- Shadow: shadow kanan saja: 4px 0 14px rgba(0,0,0,0.08)
- Item default: text-secondary, no bg
- Item hover: bg-base, shadow-flat
- Item active: shadow-pressed, gradient teks (primary)
- Icon: 20px, Lucide
```

### 6.6 Badge / Chip

```
Variants menggunakan soft color:
- income    → bg success-soft, text success-text
- expense   → bg danger-soft, text danger-text
- transfer  → bg info-soft, text info-text
- pending   → bg warning-soft, text warning-text
- radius: --radius-full
```

### 6.7 Progress Bar (Budget)

```
- Track: --shadow-sunken, rounded-full
- Fill: gradient (success → warning → danger tergantung %)
  - 0-70%  → success gradient
  - 70-90% → warning gradient
  - 90%+   → danger gradient
- Animasi: fill dari kiri, duration 600ms ease-out
```

---

## 7. Chart Design

Semua chart menggunakan **Recharts** dengan custom styling:

| Chart Type | Digunakan Di |
|------------|-------------|
| Area Chart (gradient fill) | Dashboard income/expense trend, net worth |
| Bar Chart | Budget comparison per category |
| Donut Chart | Distribusi pengeluaran per kategori |
| Line Chart | Portfolio performance |
| Composed Chart | Monthly finance summary |

**Gradient Fill Chart:**
```
- Area income: dari #10B981 → transparent
- Area expense: dari #F43F5E → transparent
- Line stroke: primary gradient dashed
```

---

## 8. Animasi & Transisi

| Interaksi | Duration | Easing |
|-----------|----------|--------|
| Shadow transition (hover) | `200ms` | `ease-out` |
| Button press | `100ms` | `ease-in` |
| Page enter | `300ms` | `ease-out` |
| Card list stagger | `50ms` delay per item | `ease-out` |
| Modal open | `250ms` scale + fade | `spring` |
| Number count-up | `800ms` | `ease-out` (Framer Motion) |
| Sidebar collapse | `300ms` | `ease-in-out` |

**Prinsip Animasi:**
- Tidak ada animasi yang menghalangi interaksi user
- Semua animasi bisa di-skip via `prefers-reduced-motion`
- Gunakan `will-change: transform` hanya pada elemen yang benar-benar beranimasi

---

## 9. Pages Overview

| Halaman | Path | Deskripsi |
|---------|------|-----------|
| Login | `/login` | Form login, link ke register |
| Register | `/register` | Form register |
| Dashboard | `/dashboard` | Overview: saldo, income/expense bulan ini, grafik, bills mendatang |
| Transactions | `/transactions` | List transaksi, filter, create/edit |
| Accounts | `/accounts` | List rekening, detail saldo |
| Budget | `/budget` | Budget per bulan, progress bar per kategori |
| Bills | `/bills` | Tagihan mendatang, pay bill |
| Recurring | `/recurring` | Aturan transaksi berulang |
| Investments | `/investments/portfolio` | Portfolio summary |
| — Assets | `/investments/assets` | Daftar aset investasi |
| — Inv. Txn | `/investments/transactions` | BUY/SELL/DIVIDEND history |
| — Watchlist | `/investments/watchlist` | Watchlist + price alerts |
| Debts | `/debts` | Hutang & piutang, payment history |
| Reports | `/reports` | Monthly summary, net worth chart, performance |
| Settings | `/settings` | Profile, preferensi currency, timezone |

---

## 10. Responsiveness

- **Mobile first** — semua layout didesain untuk mobile, kemudian di-extend ke desktop
- Sidebar di mobile: **bottom navigation bar** (5 icon utama)
- Sidebar di desktop: side panel 240px
- Grid stat cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`
- Chart: full width, height menyesuaikan viewport
- Modal: full screen di mobile, centered 480-560px di desktop

---

## 11. Dark Mode (Opsional — Fase 2)

Dark mode neumorphism menggunakan background gelap:
- `--bg-base-dark`: `#1E2A3A`
- `--bg-surface-dark`: `#253347`
- `--shadow-dark-dark`: `#16202E`
- `--shadow-light-dark`: `#2A3E57`

Implementasi via Tailwind `dark:` class + `data-theme="dark"` di `<html>`.

---

## 12. Aksesibilitas

- Semua interactive element memiliki `focus-visible` ring dengan warna primary
- Kontras teks minimal **4.5:1** (WCAG AA)
- Semua icon disertai `aria-label` atau teks tersembunyi (`sr-only`)
- Form input memiliki label yang terasosiasi (`htmlFor`)
- Loading state menggunakan skeleton neumorphism, bukan spinner saja
