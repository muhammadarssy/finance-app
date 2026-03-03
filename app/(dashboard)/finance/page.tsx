'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Plus, Trash2, Archive, Wallet, CreditCard, Smartphone, TrendingUp,
  Calendar, CheckCircle, AlertCircle, RefreshCw, Play, ToggleLeft, ToggleRight,
  HandCoins, ArrowDownLeft, ArrowUpRight, Target, ChevronLeft, ChevronRight,
  Search,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import api from '@/lib/axios'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonCard, SkeletonRow } from '@/components/ui/Skeleton'
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateAccount } from '@/components/ui/QuickCreateAccount'
import { QuickCreateCategory } from '@/components/ui/QuickCreateCategory'
import { QuickCreateTag } from '@/components/ui/QuickCreateTag'
import { accountsService } from '@/services/accounts.service'
import { transactionsService } from '@/services/transactions.service'
import { categoriesService } from '@/services/categories.service'
import { budgetsService } from '@/services/budgets.service'
import { billsService } from '@/services/bills.service'
import { debtsService } from '@/services/debts.service'
import { tagsService } from '@/services/tags.service'
import { formatCurrency, formatDate, formatRelative } from '@/lib/utils'
import type { AccountType, DebtType, RecurringRule, TransactionType, ApiResponse } from '@/types'

// ── Constants ────────────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

const accountTypeIcons: Record<AccountType, React.ReactNode> = {
  CASH: <Wallet size={18} />, BANK: <CreditCard size={18} />,
  EWALLET: <Smartphone size={18} />, INVESTMENT: <TrendingUp size={18} />,
}
const accountTypeGradients: Record<AccountType, string> = {
  CASH: 'var(--success-gradient)', BANK: 'var(--primary-gradient)',
  EWALLET: 'var(--secondary-gradient)', INVESTMENT: 'var(--info-gradient)',
}
const scheduleLabel: Record<string, string> = {
  DAILY: 'Harian', WEEKLY: 'Mingguan', MONTHLY: 'Bulanan', YEARLY: 'Tahunan',
}

// ── Schemas ──────────────────────────────────────────────────────────────────
const txnSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER']),
  description: z.string().min(1, 'Deskripsi wajib diisi'),
  amount: z.string().min(1, 'Nominal wajib diisi'),
  occurredAt: z.string().min(1),
  accountId: z.string().optional(),
  fromAccountId: z.string().optional(),
  toAccountId: z.string().optional(),
  categoryId: z.string().optional(),
  notes: z.string().optional(),
})
type TxnForm = z.infer<typeof txnSchema>

const accountSchema = z.object({
  name: z.string().min(1, 'Nama akun wajib diisi'),
  type: z.enum(['CASH', 'BANK', 'EWALLET', 'INVESTMENT']),
  currency: z.string().min(1),
  startingBalance: z.string().min(1),
})
type AccForm = z.infer<typeof accountSchema>

const billSchema = z.object({
  name: z.string().min(1),
  amount: z.string().min(1),
  dueDate: z.string().min(1),
  categoryId: z.string().optional(),
  accountId: z.string().optional(),
})
type BillForm = z.infer<typeof billSchema>

const recurringSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.string().min(1),
  schedule: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']),
  scheduleValue: z.string().min(1),
  accountId: z.string().min(1),
  categoryId: z.string().optional(),
})
type RecForm = z.infer<typeof recurringSchema>

const debtSchema = z.object({
  type: z.enum(['DEBT', 'RECEIVABLE']),
  personName: z.string().min(1),
  amountTotal: z.string().min(1),
  amountRemaining: z.string().min(1),
  dueDate: z.string().optional(),
})
type DebtForm = z.infer<typeof debtSchema>

// ── Tabs ─────────────────────────────────────────────────────────────────────
type Tab = 'transactions' | 'accounts' | 'budget' | 'kewajiban'
const TABS: { key: Tab; label: string }[] = [
  { key: 'transactions', label: 'Transaksi' },
  { key: 'accounts', label: 'Akun' },
  { key: 'budget', label: 'Anggaran' },
  { key: 'kewajiban', label: 'Kewajiban' },
]

// ── Page ─────────────────────────────────────────────────────────────────────
export default function FinancePage() {
  const qc = useQueryClient()
  const now = new Date()

  // ── Tab ───────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState<Tab>('transactions')

  // ── Transaction state ─────────────────────────────────────────────────────
  const [showTxnModal, setShowTxnModal] = useState(false)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [txnTypeFilter, setTxnTypeFilter] = useState('')
  const [txnSearch, setTxnSearch] = useState('')
  const [txnPage, setTxnPage] = useState(1)
  const [txnLimit, setTxnLimit] = useState(10)
  const [txnDateFrom, setTxnDateFrom] = useState('')
  const [txnDateTo, setTxnDateTo] = useState('')
  const [isSplit, setIsSplit] = useState(false)
  const [splitRows, setSplitRows] = useState<{ categoryId: string; amount: string }[]>([{ categoryId: '', amount: '' }])

  // ── Account state ─────────────────────────────────────────────────────────
  const [showAccountModal, setShowAccountModal] = useState(false)

  // ── Budget state ──────────────────────────────────────────────────────────
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [budgetMonth, setBudgetMonth] = useState(now.getMonth() + 1)
  const [budgetYear, setBudgetYear] = useState(now.getFullYear())
  const [budgetItems, setBudgetItems] = useState<{ categoryId: string; limit: string }[]>([])
  const [budgetNewItem, setBudgetNewItem] = useState({ categoryId: '', limit: '' })

  // ── Bill state ────────────────────────────────────────────────────────────
  const [showBillModal, setShowBillModal] = useState(false)
  const [billPayModal, setBillPayModal] = useState<string | null>(null)
  const [billAmountPaid, setBillAmountPaid] = useState('')
  const [billStatusFilter, setBillStatusFilter] = useState('UNPAID')

  // ── Recurring state ───────────────────────────────────────────────────────
  const [showRecurringModal, setShowRecurringModal] = useState(false)

  // ── Debt state ────────────────────────────────────────────────────────────
  const [showDebtModal, setShowDebtModal] = useState(false)
  const [debtPayModal, setDebtPayModal] = useState<string | null>(null)
  const [debtPayAmount, setDebtPayAmount] = useState('')
  const [debtTypeFilter, setDebtTypeFilter] = useState<DebtType>('DEBT')

  // ── Quick creates ─────────────────────────────────────────────────────────
  const [qcAccount, setQcAccount] = useState(false)
  const [qcCategory, setQcCategory] = useState(false)
  const [qcTag, setQcTag] = useState(false)

  // ── Queries: always (for summary strip) ──────────────────────────────────
  const { data: accounts, isLoading: loadingAccounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsService.list({ archived: false }),
  })
  const { data: summaryBudget } = useQuery({
    queryKey: ['budgets', now.getMonth() + 1, now.getFullYear()],
    queryFn: () => budgetsService.getByMonth(now.getMonth() + 1, now.getFullYear()),
  })
  const { data: viewBudgetData } = useQuery({
    queryKey: ['budgets', budgetMonth, budgetYear],
    queryFn: () => budgetsService.getByMonth(budgetMonth, budgetYear),
    enabled: tab === 'budget',
  })
  const { data: unpaidBills } = useQuery({
    queryKey: ['bills', 'UNPAID'],
    queryFn: () => billsService.list({ status: 'UNPAID' }),
  })
  const { data: openDebts } = useQuery({
    queryKey: ['debts', 'DEBT', 'OPEN'],
    queryFn: () => debtsService.list({ type: 'DEBT', status: 'OPEN' }),
  })

  // ── Queries: shared ───────────────────────────────────────────────────────
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesService.list({ includeChildren: true, archived: false }),
  })
  const { data: expenseCategories } = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => categoriesService.list({ type: 'EXPENSE', archived: false }),
  })
  const { data: tags } = useQuery({ queryKey: ['tags'], queryFn: tagsService.list })

  // ── Queries: tab-specific ─────────────────────────────────────────────────
  const { data: txnData, isLoading: loadingTxn } = useQuery({
    queryKey: ['transactions', txnTypeFilter, txnSearch, txnPage, txnLimit, txnDateFrom, txnDateTo],
    queryFn: () => transactionsService.list({
      type: txnTypeFilter as TransactionType || undefined,
      q: txnSearch || undefined,
      from: txnDateFrom || undefined,
      to: txnDateTo || undefined,
      page: txnPage, limit: txnLimit, sort: 'occurredAt:desc',
    }),
    enabled: tab === 'transactions',
  })
  const { data: bills, isLoading: loadingBills } = useQuery({
    queryKey: ['bills', billStatusFilter],
    queryFn: () => billsService.list({ status: billStatusFilter }),
    enabled: tab === 'kewajiban',
  })
  const { data: recurring, isLoading: loadingRecurring } = useQuery({
    queryKey: ['recurring'],
    queryFn: () => api.get<ApiResponse<RecurringRule[]>>('/recurring').then(r => r.data.data),
    enabled: tab === 'kewajiban',
  })
  const { data: debts, isLoading: loadingDebts } = useQuery({
    queryKey: ['debts', debtTypeFilter, 'OPEN'],
    queryFn: () => debtsService.list({ type: debtTypeFilter, status: 'OPEN' }),
    enabled: tab === 'kewajiban',
  })

  // ── Mutations: transactions ───────────────────────────────────────────────
  const createTxnMutation = useMutation({
    mutationFn: transactionsService.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Transaksi berhasil dibuat!')
      setShowTxnModal(false)
      txnReset()
      setSelectedTagIds([])
      setIsSplit(false)
      setSplitRows([{ categoryId: '', amount: '' }])
    },
    onError: () => toast.error('Gagal membuat transaksi'),
  })
  const deleteTxnMutation = useMutation({
    mutationFn: transactionsService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Transaksi dihapus')
    },
  })

  // ── Mutations: accounts ───────────────────────────────────────────────────
  const createAccountMutation = useMutation({
    mutationFn: accountsService.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Akun berhasil dibuat!')
      setShowAccountModal(false)
      accReset()
    },
    onError: () => toast.error('Gagal membuat akun'),
  })
  const archiveAccountMutation = useMutation({
    mutationFn: ({ id, isArchived }: { id: string; isArchived: boolean }) => accountsService.archive(id, isArchived),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); toast.success('Akun diarsipkan') },
  })

  // ── Mutations: budget ─────────────────────────────────────────────────────
  const upsertBudgetMutation = useMutation({
    mutationFn: budgetsService.upsert,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Anggaran disimpan!')
      setShowBudgetModal(false)
    },
  })
  const deleteBudgetMutation = useMutation({
    mutationFn: (id: string) => budgetsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Anggaran dihapus!')
    },
  })

  // ── Mutations: bills ──────────────────────────────────────────────────────
  const createBillMutation = useMutation({
    mutationFn: billsService.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bills'] })
      toast.success('Tagihan ditambahkan!')
      setShowBillModal(false)
      billReset()
    },
  })
  const payBillMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { paidAt: string; amountPaid: string } }) => billsService.pay(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bills'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Tagihan dibayar!')
      setBillPayModal(null)
    },
  })
  const deleteBillMutation = useMutation({
    mutationFn: billsService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bills'] }); toast.success('Tagihan dihapus') },
  })

  // ── Mutations: recurring ──────────────────────────────────────────────────
  const createRecurringMutation = useMutation({
    mutationFn: (data: Partial<RecurringRule>) => api.post<ApiResponse<RecurringRule>>('/recurring', data).then(r => r.data.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recurring'] }); toast.success('Aturan dibuat!'); setShowRecurringModal(false); recReset() },
  })
  const toggleRecurringMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch<ApiResponse<RecurringRule>>(`/recurring/${id}/toggle`, { isActive }).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recurring'] }),
  })
  const runRecurringMutation = useMutation({
    mutationFn: (id: string) => api.post(`/recurring/${id}/run`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recurring'] })
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Transaksi berhasil dibuat!')
    },
  })
  const deleteRecurringMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/recurring/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recurring'] }); toast.success('Aturan dihapus') },
  })

  // ── Mutations: debts ──────────────────────────────────────────────────────
  const createDebtMutation = useMutation({
    mutationFn: debtsService.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debts'] })
      toast.success('Berhasil ditambahkan!')
      setShowDebtModal(false)
      debtReset()
    },
  })
  const debtPaymentMutation = useMutation({
    mutationFn: ({ id, amountPaid }: { id: string; amountPaid: string }) =>
      debtsService.addPayment(id, { amountPaid, paidAt: new Date().toISOString() }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['debts'] }); toast.success('Pembayaran dicatat!'); setDebtPayModal(null) },
  })
  const closeDebtMutation = useMutation({
    mutationFn: debtsService.close,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['debts'] }); toast.success('Hutang ditutup!') },
  })
  const deleteDebtMutation = useMutation({
    mutationFn: debtsService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['debts'] }); toast.success('Dihapus!') },
  })

  // ── Forms ─────────────────────────────────────────────────────────────────
  const {
    register: txnReg, handleSubmit: txnSubmit, watch: txnWatch,
    reset: txnReset, setValue: txnSetValue, formState: { errors: txnErrors },
  } = useForm<TxnForm>({
    resolver: zodResolver(txnSchema),
    defaultValues: { type: 'EXPENSE', occurredAt: new Date().toISOString().slice(0, 16) },
  })
  const txnType = txnWatch('type')

  const {
    register: accReg, handleSubmit: accSubmit,
    reset: accReset, formState: { errors: accErrors },
  } = useForm<AccForm>({
    resolver: zodResolver(accountSchema),
    defaultValues: { type: 'BANK', currency: 'IDR', startingBalance: '0' },
  })

  const {
    register: billReg, handleSubmit: billSubmit,
    reset: billReset, setValue: billSetValue, formState: { errors: billErrors },
  } = useForm<BillForm>({ resolver: zodResolver(billSchema) })

  const {
    register: recReg, handleSubmit: recSubmit,
    reset: recReset, setValue: recSetValue, formState: { errors: recErrors },
  } = useForm<RecForm>({
    resolver: zodResolver(recurringSchema),
    defaultValues: { type: 'EXPENSE', schedule: 'MONTHLY', scheduleValue: '1' },
  })

  const {
    register: debtReg, handleSubmit: debtSubmit,
    reset: debtReset, formState: { errors: debtErrors },
  } = useForm<DebtForm>({
    resolver: zodResolver(debtSchema),
    defaultValues: { type: 'DEBT' },
  })

  // ── Tag toggle ────────────────────────────────────────────────────────────
  const toggleTag = (id: string) =>
    setSelectedTagIds(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id])

  // ── Select options ────────────────────────────────────────────────────────
  const accountOptions = [
    { value: '', label: '— Pilih Akun —' },
    ...(accounts?.map(a => ({ value: a.id, label: a.name })) || []),
  ]
  const categoryOptions = [
    { value: '', label: '— Pilih Kategori —' },
    ...(categories?.map(c => ({ value: c.id, label: c.name })) || []),
  ]
  const expenseCategoryOptions = [
    { value: '', label: '— Pilih Kategori —' },
    ...(expenseCategories?.map(c => ({ value: c.id, label: c.name })) || []),
  ]

  // ── Summary metrics (pakai totalSpent/totalPercent dari backend) ─────────
  const totalBalance = accounts?.reduce((s, a) => s + parseFloat(a.currentBalance || '0'), 0) || 0
  const budgetPct = summaryBudget?.totalPercent ?? 0
  const unpaidCount = unpaidBills?.length || 0
  const totalDebt = openDebts?.reduce((s, d) => s + parseFloat(d.amountRemaining), 0) || 0

  // ── Budget helpers ────────────────────────────────────────────────────────
  const viewBudget = viewBudgetData
  const viewBudgetTotal = viewBudget?.items.reduce((s, i) => s + i.limitAmount, 0) ?? 0
  const viewBudgetSpent = viewBudget?.totalSpent ?? 0
  const viewBudgetRemaining = viewBudget?.totalRemaining ?? 0
  const viewBudgetPercent = viewBudget?.totalPercent ?? 0
  const selectedBill = unpaidBills?.find(b => b.id === billPayModal) || bills?.find(b => b.id === billPayModal)

  const handleBudgetAddItem = () => {
    if (!budgetNewItem.categoryId || !budgetNewItem.limit) return
    setBudgetItems(prev => [...prev.filter(i => i.categoryId !== budgetNewItem.categoryId), budgetNewItem])
    setBudgetNewItem({ categoryId: '', limit: '' })
  }

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Keuangan" subtitle="Ringkasan & kelola keuangan" />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">

        {/* ── Summary Strip ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              label: 'Total Saldo',
              value: formatCurrency(totalBalance),
              sub: `${accounts?.length || 0} akun aktif`,
              color: 'var(--primary-gradient)',
              icon: <Wallet size={18} />,
            },
            {
              label: 'Anggaran Bulan Ini',
              value: `${budgetPct}%`,
              sub: (summaryBudget?.items.length ?? 0) > 0 ? `${formatCurrency(summaryBudget?.totalSpent ?? 0)} / ${formatCurrency(summaryBudget?.items.reduce((s, i) => s + i.limitAmount, 0) ?? 0)}` : 'Belum diatur',
              color: budgetPct >= 100 ? 'var(--danger-gradient)' : budgetPct >= 70 ? 'var(--warning-gradient)' : 'var(--success-gradient)',
              icon: <Target size={18} />,
            },
            {
              label: 'Tagihan Belum Bayar',
              value: String(unpaidCount),
              sub: unpaidCount > 0 ? 'Segera cek tagihan' : 'Semua lunas',
              color: unpaidCount > 0 ? 'var(--warning-gradient)' : 'var(--success-gradient)',
              icon: <Calendar size={18} />,
            },
            {
              label: 'Total Hutang',
              value: formatCurrency(totalDebt),
              sub: `${openDebts?.length || 0} hutang aktif`,
              color: totalDebt > 0 ? 'var(--danger-gradient)' : 'var(--success-gradient)',
              icon: <HandCoins size={18} />,
            },
          ].map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card padding="sm">
                <div className="flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ background: item.color, boxShadow: 'var(--shadow-flat)' }}
                  >
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.label}</p>
                    <p className="text-base font-bold font-mono-finance truncate" style={{ color: 'var(--text-primary)' }}>{item.value}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{item.sub}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* ── Tab Bar ────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-sunken)' }}>
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="flex-1 text-sm font-medium py-2 px-2 rounded-lg transition-all duration-200"
              style={{
                background: tab === t.key ? 'var(--bg-surface)' : 'transparent',
                color: tab === t.key ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: tab === t.key ? 'var(--shadow-flat)' : 'none',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ════════════════════════════════════════════════════════════════ */}
        {/* Tab: Transaksi                                                  */}
        {/* ════════════════════════════════════════════════════════════════ */}
        {tab === 'transactions' && (
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                  <input
                    className="w-full h-10 pl-9 pr-4 text-sm rounded-xl outline-none"
                    style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: 'var(--text-primary)' }}
                    placeholder="Cari transaksi..."
                    value={txnSearch}
                    onChange={e => { setTxnSearch(e.target.value); setTxnPage(1) }}
                  />
                </div>
                <select
                  className="h-10 px-3 text-sm rounded-xl outline-none cursor-pointer shrink-0"
                  style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: 'var(--text-primary)' }}
                  value={txnTypeFilter}
                  onChange={e => { setTxnTypeFilter(e.target.value); setTxnPage(1) }}
                >
                  <option value="">Semua Tipe</option>
                  <option value="INCOME">Pemasukan</option>
                  <option value="EXPENSE">Pengeluaran</option>
                  <option value="TRANSFER">Transfer</option>
                </select>
                <Button variant="primary" size="sm" className="shrink-0" onClick={() => setShowTxnModal(true)}>
                  <Plus size={14} /> Tambah
                </Button>
              </div>
              {/* Date range + limit */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  className="h-9 px-3 text-sm rounded-xl outline-none"
                  style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: txnDateFrom ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  value={txnDateFrom}
                  onChange={e => { setTxnDateFrom(e.target.value); setTxnPage(1) }}
                  title="Dari tanggal"
                />
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>—</span>
                <input
                  type="date"
                  className="h-9 px-3 text-sm rounded-xl outline-none"
                  style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: txnDateTo ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  value={txnDateTo}
                  onChange={e => { setTxnDateTo(e.target.value); setTxnPage(1) }}
                  title="Sampai tanggal"
                />
                {(txnDateFrom || txnDateTo) && (
                  <button
                    className="text-xs px-2 py-1 rounded-lg"
                    style={{ color: 'var(--danger-from)', background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)' }}
                    onClick={() => { setTxnDateFrom(''); setTxnDateTo(''); setTxnPage(1) }}
                  >
                    Reset
                  </button>
                )}
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Tampilkan</span>
                  <select
                    className="h-9 px-2 text-sm rounded-xl outline-none cursor-pointer"
                    style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: 'var(--text-primary)' }}
                    value={txnLimit}
                    onChange={e => { setTxnLimit(Number(e.target.value)); setTxnPage(1) }}
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    / {txnData?.pagination?.total ?? 0} data
                  </span>
                </div>
              </div>
            </div>

            <Card padding="none">
              <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3">
                  {['Deskripsi', 'Kategori', 'Tanggal', 'Nominal', ''].map((h, i) => (
                    <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</span>
                  ))}
                </div>
                {loadingTxn ? (
                  <div className="px-5">{[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}</div>
                ) : txnData?.transactions?.map((txn, idx) => (
                  <motion.div
                    key={txn.id}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="flex md:grid md:grid-cols-[2fr_1fr_1fr_1fr_auto] items-center gap-3 md:gap-4 px-4 md:px-5 py-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-none">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{
                          background: txn.type === 'INCOME' ? 'var(--success-gradient)' : txn.type === 'EXPENSE' ? 'var(--danger-gradient)' : 'var(--info-gradient)',
                          boxShadow: 'var(--shadow-flat)',
                        }}
                      >
                        {txn.type === 'INCOME' ? '+' : txn.type === 'EXPENSE' ? '-' : '⇄'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{txn.description}</p>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant={txn.type === 'INCOME' ? 'income' : txn.type === 'EXPENSE' ? 'expense' : 'transfer'} className="md:hidden">
                            {txn.type === 'INCOME' ? 'Masuk' : txn.type === 'EXPENSE' ? 'Keluar' : 'Transfer'}
                          </Badge>
                          {txn.tags?.map((tag, i) => (
                            <span
                              key={tag.id ?? i}
                              className="px-1.5 py-0.5 rounded-full text-white font-semibold"
                              style={{ fontSize: '10px', background: tag.color || 'var(--info-soft)' }}
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="hidden md:block text-sm truncate" style={{ color: 'var(--text-secondary)' }}>
                      {txn.category?.name || '—'}
                    </span>
                    <span className="hidden md:block text-xs" style={{ color: 'var(--text-muted)' }}>
                      {formatRelative(txn.occurredAt)}
                    </span>
                    <span
                      className="text-sm font-bold font-mono-finance shrink-0 md:shrink"
                      style={{ color: txn.type === 'INCOME' ? 'var(--success-from)' : txn.type === 'EXPENSE' ? 'var(--danger-from)' : 'var(--text-primary)' }}
                    >
                      {txn.type === 'INCOME' ? '+' : txn.type === 'EXPENSE' ? '-' : ''}{formatCurrency(txn.amount)}
                    </span>
                    <button
                      className="p-1.5 rounded-lg hover:bg-red-50 shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                      onClick={() => deleteTxnMutation.mutate(txn.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </motion.div>
                ))}
                {!loadingTxn && !txnData?.transactions?.length && (
                  <div className="text-center py-14" style={{ color: 'var(--text-muted)' }}>
                    <p className="text-sm">Belum ada transaksi</p>
                    <Button variant="primary" size="sm" className="mt-4" onClick={() => setShowTxnModal(true)}>
                      <Plus size={14} /> Tambah
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            {/* Pagination */}
            {(txnData?.pagination?.totalPages ?? 0) > 1 && (
              <div className="flex items-center justify-center gap-3">
                <Button variant="secondary" size="sm" disabled={txnPage === 1} onClick={() => setTxnPage(p => p - 1)}>
                  <ChevronLeft size={14} />
                </Button>
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {txnPage} / {txnData?.pagination?.totalPages}
                </span>
                <Button variant="secondary" size="sm" disabled={txnPage === txnData?.pagination?.totalPages} onClick={() => setTxnPage(p => p + 1)}>
                  <ChevronRight size={14} />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════ */}
        {/* Tab: Akun                                                       */}
        {/* ════════════════════════════════════════════════════════════════ */}
        {tab === 'accounts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Daftar Akun ({accounts?.length || 0})
              </h2>
              <Button variant="primary" size="sm" onClick={() => setShowAccountModal(true)}>
                <Plus size={14} /> Tambah Akun
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loadingAccounts ? (
                [...Array(3)].map((_, i) => <SkeletonCard key={i} />)
              ) : accounts?.map((account, idx) => (
                <motion.div key={account.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.07 }}>
                  <Card hoverable>
                    <div className="flex items-start gap-4">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ background: accountTypeGradients[account.type as AccountType], boxShadow: 'var(--shadow-flat)' }}
                      >
                        {accountTypeIcons[account.type as AccountType]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{account.name}</p>
                          <button
                            onClick={() => archiveAccountMutation.mutate({ id: account.id, isArchived: true })}
                            className="p-1 rounded-lg hover:bg-white/50 ml-1"
                            style={{ color: 'var(--text-muted)' }}
                            title="Arsipkan"
                          >
                            <Archive size={13} />
                          </button>
                        </div>
                        <Badge variant={account.type === 'BANK' ? 'info' : account.type === 'EWALLET' ? 'income' : account.type === 'INVESTMENT' ? 'transfer' : 'default'}>
                          {account.type}
                        </Badge>
                        <p className="text-xl font-bold font-mono-finance mt-2" style={{ color: 'var(--text-primary)' }}>
                          {formatCurrency(account.currentBalance, account.currency)}
                        </p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
              {!loadingAccounts && !accounts?.length && (
                <div className="col-span-3 text-center py-14" style={{ color: 'var(--text-muted)' }}>
                  <Wallet size={40} strokeWidth={1} className="mx-auto mb-3" />
                  <p className="text-sm">Belum ada akun</p>
                  <Button variant="primary" size="sm" className="mt-4" onClick={() => setShowAccountModal(true)}>
                    <Plus size={14} /> Tambah Akun
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════ */}
        {/* Tab: Anggaran                                                   */}
        {/* ════════════════════════════════════════════════════════════════ */}
        {tab === 'budget' && (
          <div className="space-y-5">
            {/* Month navigator */}
            <div className="flex items-center justify-between">
              <Button variant="secondary" size="sm" onClick={() => {
                if (budgetMonth === 1) { setBudgetMonth(12); setBudgetYear(y => y - 1) } else setBudgetMonth(m => m - 1)
              }}>
                <ChevronLeft size={16} />
              </Button>
              <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {MONTHS_FULL[budgetMonth - 1]} {budgetYear}
              </h2>
              <Button variant="secondary" size="sm" onClick={() => {
                if (budgetMonth === 12) { setBudgetMonth(1); setBudgetYear(y => y + 1) } else setBudgetMonth(m => m + 1)
              }}>
                <ChevronRight size={16} />
              </Button>
            </div>

            {/* Budget summary card */}
            {viewBudget && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <div className="rounded-2xl p-5 text-white" style={{ background: 'var(--primary-gradient)', boxShadow: 'var(--shadow-raised)' }}>
                  <div className="flex justify-between mb-4">
                    <div>
                      <p className="text-xs opacity-70 mb-1">Total Anggaran</p>
                      <p className="text-2xl font-bold font-mono-finance">{formatCurrency(viewBudgetTotal)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs opacity-70 mb-1">Terpakai</p>
                      <p className="text-2xl font-bold font-mono-finance">{formatCurrency(viewBudgetSpent)}</p>
                    </div>
                  </div>
                  <div className="w-full rounded-full overflow-hidden h-2" style={{ background: 'rgba(255,255,255,0.2)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${viewBudgetPercent}%`,
                        background: 'rgba(255,255,255,0.9)',
                        transition: 'width 600ms ease-out',
                      }}
                    />
                  </div>
                  <p className="text-xs opacity-70 mt-2 text-right">Sisa: {formatCurrency(viewBudgetRemaining)}</p>
                </div>
              </motion.div>
            )}

            <div className="flex justify-end gap-2">
              {viewBudget?.id && (
                <Button
                  variant="danger"
                  size="sm"
                  loading={deleteBudgetMutation.isPending}
                  onClick={() => {
                    if (!confirm(`Hapus anggaran ${MONTHS_FULL[budgetMonth - 1]} ${budgetYear}?`)) return
                    deleteBudgetMutation.mutate(viewBudget.id!)
                  }}
                >
                  <Trash2 size={14} /> Hapus
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => {
                setBudgetItems(viewBudget?.items.map(i => ({ categoryId: i.categoryId, limit: String(i.limitAmount ?? '') })) || [])
                setShowBudgetModal(true)
              }}>
                <Plus size={14} /> {viewBudget?.id ? 'Edit Anggaran' : 'Buat Anggaran'}
              </Button>
            </div>

            {viewBudget?.items.length ? (
              <div className="space-y-3">
                {viewBudget.items.map((item, idx) => (
                  <motion.div key={item.categoryId} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.06 }}>
                    <Card>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm"
                            style={{ background: item.category?.color || 'var(--primary-gradient)', boxShadow: 'var(--shadow-flat)' }}
                          >
                            {item.category?.icon || <Target size={16} />}
                          </div>
                          <div>
                            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{item.category?.name || 'Kategori'}</p>
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatCurrency(item.spent)} dari {formatCurrency(item.limitAmount)}</p>
                          </div>
                        </div>
                        <span className="text-sm font-bold font-mono-finance" style={{ color: item.percentUsed >= 100 ? 'var(--danger-from)' : item.percentUsed >= 70 ? 'var(--warning-from)' : 'var(--success-from)' }}>
                          {formatCurrency(item.remaining)} sisa
                        </span>
                      </div>
                      <ProgressBar value={item.spent} max={item.limitAmount} showPercent={true} />
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-14" style={{ color: 'var(--text-muted)' }}>
                <Target size={40} strokeWidth={1} className="mx-auto mb-3" />
                <p className="text-sm font-medium">Belum ada anggaran bulan ini</p>
                <p className="text-xs mt-1">Buat anggaran untuk memantau pengeluaran</p>
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════ */}
        {/* Tab: Kewajiban (Tagihan + Berulang + Hutang)                    */}
        {/* ════════════════════════════════════════════════════════════════ */}
        {tab === 'kewajiban' && (
          <div className="space-y-8">

            {/* ── Tagihan ─────────────────────────────────────────────── */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Tagihan</h2>
                <div className="flex items-center gap-2">
                  <div className="flex rounded-xl overflow-hidden" style={{ boxShadow: 'var(--shadow-flat)' }}>
                    {['UNPAID', 'PAID'].map(s => (
                      <button
                        key={s}
                        onClick={() => setBillStatusFilter(s)}
                        className="px-3 h-8 text-xs font-semibold transition-all"
                        style={{
                          background: billStatusFilter === s ? 'var(--primary-gradient)' : 'var(--bg-surface)',
                          color: billStatusFilter === s ? '#fff' : 'var(--text-secondary)',
                        }}
                      >
                        {s === 'UNPAID' ? 'Belum Bayar' : 'Lunas'}
                      </button>
                    ))}
                  </div>
                  <Button variant="primary" size="sm" onClick={() => setShowBillModal(true)}>
                    <Plus size={14} /> Tambah
                  </Button>
                </div>
              </div>
              <Card padding="none">
                <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                  {loadingBills ? (
                    <div className="px-5">{[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}</div>
                  ) : bills?.map((bill, idx) => {
                    const daysLeft = Math.ceil((new Date(bill.dueDate).getTime() - Date.now()) / 86400000)
                    const isOverdue = daysLeft < 0 && bill.status === 'UNPAID'
                    const isUrgent = daysLeft >= 0 && daysLeft <= 3 && bill.status === 'UNPAID'
                    return (
                      <motion.div key={bill.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}
                        className="flex items-center gap-4 px-5 py-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            background: bill.status === 'PAID' ? 'var(--success-soft)' : isOverdue ? 'var(--danger-soft)' : isUrgent ? 'var(--warning-soft)' : 'var(--info-soft)',
                            color: bill.status === 'PAID' ? 'var(--success-text)' : isOverdue ? 'var(--danger-text)' : isUrgent ? 'var(--warning-text)' : 'var(--info-text)',
                          }}>
                          {bill.status === 'PAID' ? <CheckCircle size={18} /> : isOverdue ? <AlertCircle size={18} /> : <Calendar size={18} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{bill.name}</p>
                          <p className="text-xs mt-0.5" style={{ color: isOverdue ? 'var(--danger-from)' : 'var(--text-muted)' }}>
                            {formatDate(bill.dueDate)} · {isOverdue ? `Terlambat ${Math.abs(daysLeft)} hari` : bill.status === 'PAID' ? 'Lunas' : daysLeft === 0 ? 'Hari ini' : `${daysLeft} hari lagi`}
                          </p>
                        </div>
                        <div className="text-right shrink-0 mr-3">
                          <p className="text-base font-bold font-mono-finance" style={{ color: 'var(--text-primary)' }}>{formatCurrency(bill.amount)}</p>
                          <Badge variant={bill.status === 'PAID' ? 'income' : isOverdue ? 'expense' : isUrgent ? 'warning' : 'info'}>
                            {bill.status === 'PAID' ? 'Lunas' : isOverdue ? 'Terlambat' : isUrgent ? 'Segera' : 'Mendatang'}
                          </Badge>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {bill.status === 'UNPAID' && (
                            <button onClick={() => { setBillPayModal(bill.id); setBillAmountPaid(bill.amount) }}
                              className="p-1.5 rounded-lg text-xs font-semibold"
                              style={{ background: 'var(--success-soft)', color: 'var(--success-text)' }}>
                              Bayar
                            </button>
                          )}
                          <button onClick={() => deleteBillMutation.mutate(bill.id)} className="p-1.5 rounded-lg hover:bg-red-50" style={{ color: 'var(--text-muted)' }}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </motion.div>
                    )
                  })}
                  {!loadingBills && !bills?.length && (
                    <p className="text-sm text-center py-10" style={{ color: 'var(--text-muted)' }}>Tidak ada tagihan</p>
                  )}
                </div>
              </Card>
            </div>

            {/* ── Berulang ─────────────────────────────────────────────── */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Transaksi Berulang ({recurring?.length || 0})</h2>
                <Button variant="primary" size="sm" onClick={() => setShowRecurringModal(true)}>
                  <Plus size={14} /> Tambah
                </Button>
              </div>
              {loadingRecurring ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {recurring?.map((rule, idx) => (
                    <motion.div key={rule.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.07 }}>
                      <Card>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                              style={{ background: rule.type === 'INCOME' ? 'var(--success-gradient)' : 'var(--danger-gradient)', boxShadow: 'var(--shadow-flat)' }}>
                              <RefreshCw size={18} />
                            </div>
                            <div>
                              <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{rule.name}</p>
                              <Badge variant={rule.type === 'INCOME' ? 'income' : 'expense'}>{rule.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}</Badge>
                            </div>
                          </div>
                          <button onClick={() => toggleRecurringMutation.mutate({ id: rule.id, isActive: !rule.isActive })}
                            style={{ color: rule.isActive ? 'var(--success-from)' : 'var(--text-muted)' }}>
                            {rule.isActive ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                          </button>
                        </div>
                        <p className="text-xl font-bold font-mono-finance mb-2" style={{ color: 'var(--text-primary)' }}>{formatCurrency(rule.amount)}</p>
                        <div className="flex items-center justify-between">
                          <div className="text-xs space-y-0.5" style={{ color: 'var(--text-muted)' }}>
                            <p>Jadwal: <span style={{ color: 'var(--text-secondary)' }}>{scheduleLabel[rule.schedule]}</span></p>
                            {rule.nextRunAt && <p>Berikutnya: <span style={{ color: 'var(--text-secondary)' }}>{new Date(rule.nextRunAt).toLocaleDateString('id-ID')}</span></p>}
                          </div>
                          <div className="flex gap-1">
                            <button className="p-1.5 rounded-lg" style={{ background: 'var(--info-soft)', color: 'var(--info-text)' }}
                              onClick={() => runRecurringMutation.mutate(rule.id)} title="Jalankan sekarang">
                              <Play size={13} />
                            </button>
                            <button className="p-1.5 rounded-lg hover:bg-red-50" style={{ color: 'var(--text-muted)' }}
                              onClick={() => deleteRecurringMutation.mutate(rule.id)}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                  {!recurring?.length && (
                    <div className="col-span-2 text-center py-10" style={{ color: 'var(--text-muted)' }}>
                      <RefreshCw size={36} strokeWidth={1} className="mx-auto mb-2" />
                      <p className="text-sm">Belum ada aturan berulang</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Hutang ───────────────────────────────────────────────── */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Hutang & Piutang</h2>
                <div className="flex items-center gap-2">
                  <div className="flex rounded-xl overflow-hidden" style={{ boxShadow: 'var(--shadow-flat)' }}>
                    {(['DEBT', 'RECEIVABLE'] as DebtType[]).map(t => (
                      <button key={t} onClick={() => setDebtTypeFilter(t)}
                        className="px-3 h-8 text-xs font-semibold flex items-center gap-1 transition-all"
                        style={{
                          background: debtTypeFilter === t ? 'var(--primary-gradient)' : 'var(--bg-surface)',
                          color: debtTypeFilter === t ? '#fff' : 'var(--text-secondary)',
                        }}>
                        {t === 'DEBT' ? <ArrowUpRight size={12} /> : <ArrowDownLeft size={12} />}
                        {t === 'DEBT' ? 'Hutang' : 'Piutang'}
                      </button>
                    ))}
                  </div>
                  <Button variant="primary" size="sm" onClick={() => setShowDebtModal(true)}>
                    <Plus size={14} /> Tambah
                  </Button>
                </div>
              </div>
              {loadingDebts ? (
                <div className="space-y-3">{[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}</div>
              ) : debts?.map((debt, idx) => {
                const total = parseFloat(debt.amountTotal)
                const remaining = parseFloat(debt.amountRemaining)
                const paid = total - remaining
                return (
                  <motion.div key={debt.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.06 }}>
                    <Card className="mb-3">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                            style={{ background: debtTypeFilter === 'DEBT' ? 'var(--danger-gradient)' : 'var(--success-gradient)', boxShadow: 'var(--shadow-flat)' }}>
                            <HandCoins size={18} />
                          </div>
                          <div>
                            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{debt.personName}</p>
                            {debt.dueDate && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Jatuh tempo: {formatDate(debt.dueDate)}</p>}
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button className="p-1.5 rounded-lg text-xs"
                            style={{ background: 'var(--success-soft)', color: 'var(--success-text)' }}
                            onClick={() => { setDebtPayModal(debt.id); setDebtPayAmount('') }}>
                            Catat Bayar
                          </button>
                          <button className="p-1.5 rounded-lg" style={{ background: 'var(--info-soft)', color: 'var(--info-text)' }}
                            onClick={() => closeDebtMutation.mutate(debt.id)}>
                            <CheckCircle size={13} />
                          </button>
                          <button className="p-1.5 rounded-lg hover:bg-red-50" style={{ color: 'var(--text-muted)' }}
                            onClick={() => deleteDebtMutation.mutate(debt.id)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between mb-2">
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Terbayar: <span className="font-semibold" style={{ color: 'var(--success-from)' }}>{formatCurrency(paid)}</span>
                        </span>
                        <span className="text-sm font-bold font-mono-finance"
                          style={{ color: debtTypeFilter === 'DEBT' ? 'var(--danger-from)' : 'var(--success-from)' }}>
                          Sisa: {formatCurrency(remaining)}
                        </span>
                      </div>
                      <ProgressBar value={paid} max={total} showPercent={true} />
                    </Card>
                  </motion.div>
                )
              })}
              {!loadingDebts && !debts?.length && (
                <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                  <HandCoins size={36} strokeWidth={1} className="mx-auto mb-2" />
                  <p className="text-sm">Tidak ada {debtTypeFilter === 'DEBT' ? 'hutang' : 'piutang'}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* Modals                                                               */}
      {/* ══════════════════════════════════════════════════════════════════════ */}

      {/* Tambah Transaksi */}
      <Modal open={showTxnModal} onClose={() => { setShowTxnModal(false); txnReset(); setSelectedTagIds([]); setIsSplit(false); setSplitRows([{ categoryId: '', amount: '' }]) }} title="Tambah Transaksi" size="md">
        <form onSubmit={txnSubmit(d => createTxnMutation.mutate({
          ...d,
          tagIds: selectedTagIds,
          occurredAt: new Date(d.occurredAt).toISOString(),
          ...(isSplit && txnType !== 'TRANSFER' ? {
            categoryId: undefined,
            splits: splitRows.filter(r => r.amount).map(r => ({
              categoryId: r.categoryId || undefined,
              amount: parseFloat(r.amount),
            })),
          } : {}),
        }))} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Tipe Transaksi</label>
            <div className="flex gap-2">
              {(['EXPENSE', 'INCOME', 'TRANSFER'] as const).map(t => (
                <button key={t} type="button" onClick={() => txnSetValue('type', t)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                  style={{
                    background: txnType === t ? (t === 'INCOME' ? 'var(--success-gradient)' : t === 'EXPENSE' ? 'var(--danger-gradient)' : 'var(--info-gradient)') : 'var(--bg-base)',
                    color: txnType === t ? '#fff' : 'var(--text-secondary)',
                    boxShadow: txnType === t ? 'var(--shadow-flat)' : 'var(--shadow-sunken)',
                  }}>
                  {t === 'INCOME' ? 'Pemasukan' : t === 'EXPENSE' ? 'Pengeluaran' : 'Transfer'}
                </button>
              ))}
            </div>
          </div>
          <Input label="Deskripsi" placeholder="Makan siang, Gaji, dll" error={txnErrors.description?.message} {...txnReg('description')} />
          {!isSplit && (
            <Input label="Nominal" placeholder="50000" type="number" error={txnErrors.amount?.message} {...txnReg('amount')} />
          )}
          <Input label="Tanggal & Waktu" type="datetime-local" error={txnErrors.occurredAt?.message} {...txnReg('occurredAt')} />
          {txnType === 'TRANSFER' ? (
            <div className="grid grid-cols-2 gap-3">
              <SelectWithCreate label="Dari Akun" options={accountOptions} onClickCreate={() => setQcAccount(true)} {...txnReg('fromAccountId')} />
              <SelectWithCreate label="Ke Akun" options={accountOptions} onClickCreate={() => setQcAccount(true)} {...txnReg('toAccountId')} />
            </div>
          ) : (
            <SelectWithCreate label="Akun" options={accountOptions} onClickCreate={() => setQcAccount(true)} {...txnReg('accountId')} />
          )}
          {txnType !== 'TRANSFER' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Kategori</label>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isSplit
                    setIsSplit(next)
                    setSplitRows([{ categoryId: '', amount: '' }])
                    if (!next) txnSetValue('amount', '')
                  }}
                  className="text-xs font-semibold"
                  style={{ color: 'var(--primary-from)' }}
                >
                  {isSplit ? '− Satu Kategori' : '+ Split Kategori'}
                </button>
              </div>
              {!isSplit ? (
                <SelectWithCreate options={categoryOptions} onClickCreate={() => setQcCategory(true)} {...txnReg('categoryId')} />
              ) : (
                <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--bg-base)', boxShadow: 'var(--shadow-sunken)' }}>
                  {splitRows.map((row, i) => (
                    <div key={i} className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Select
                          label={i === 0 ? 'Kategori' : ''}
                          options={categoryOptions}
                          value={row.categoryId}
                          onChange={e => setSplitRows(prev => prev.map((r, j) => j === i ? { ...r, categoryId: e.target.value } : r))}
                        />
                      </div>
                      <div className="w-28">
                        <Input
                          label={i === 0 ? 'Nominal' : ''}
                          type="number"
                          placeholder="0"
                          value={row.amount}
                          onChange={e => {
                            const newRows = splitRows.map((r, j) => j === i ? { ...r, amount: e.target.value } : r)
                            setSplitRows(newRows)
                            const total = newRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0)
                            if (total > 0) txnSetValue('amount', String(total))
                          }}
                        />
                      </div>
                      {splitRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSplitRows(prev => prev.filter((_, j) => j !== i))}
                          className="mb-1 p-1.5 rounded-lg"
                          style={{ color: 'var(--danger-from)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setSplitRows(prev => [...prev, { categoryId: '', amount: '' }])}
                      className="text-xs font-semibold"
                      style={{ color: 'var(--primary-from)' }}
                    >
                      + Tambah Porsi
                    </button>
                    {(() => {
                      const totalSplit = splitRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0)
                      if (!totalSplit) return null
                      return (
                        <span className="text-xs font-semibold font-mono-finance" style={{ color: 'var(--text-secondary)' }}>
                          Total: {formatCurrency(totalSplit)}
                        </span>
                      )
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Tags picker */}
          {tags && tags.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Tag</label>
                <button type="button" onClick={() => setQcTag(true)} className="text-xs font-semibold" style={{ color: 'var(--primary-from)' }}>+ Buat Tag</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {tags.map(tag => (
                  <button key={tag.id} type="button" onClick={() => toggleTag(tag.id)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{
                      background: selectedTagIds.includes(tag.id) ? (tag.color || 'var(--primary-from)') : 'var(--bg-base)',
                      color: selectedTagIds.includes(tag.id) ? '#fff' : 'var(--text-secondary)',
                      boxShadow: 'var(--shadow-sunken)',
                    }}>
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowTxnModal(false); txnReset(); setSelectedTagIds([]); setIsSplit(false); setSplitRows([{ categoryId: '', amount: '' }]) }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createTxnMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Tambah Akun */}
      <Modal open={showAccountModal} onClose={() => { setShowAccountModal(false); accReset() }} title="Tambah Akun Baru">
        <form onSubmit={accSubmit(d => createAccountMutation.mutate(d))} className="space-y-4">
          <Input label="Nama Akun" placeholder="BCA, GoPay, dll" error={accErrors.name?.message} {...accReg('name')} />
          <Select label="Tipe Akun" options={[{ value: 'BANK', label: 'Bank' }, { value: 'CASH', label: 'Tunai' }, { value: 'EWALLET', label: 'E-Wallet' }, { value: 'INVESTMENT', label: 'Investasi' }]} {...accReg('type')} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Mata Uang" options={[{ value: 'IDR', label: 'IDR (Rupiah)' }, { value: 'USD', label: 'USD (Dollar)' }]} {...accReg('currency')} />
            <Input label="Saldo Awal" type="number" placeholder="0" {...accReg('startingBalance')} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowAccountModal(false); accReset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createAccountMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Atur Anggaran */}
      <Modal open={showBudgetModal} onClose={() => setShowBudgetModal(false)} title={`Atur Anggaran — ${MONTHS_FULL[budgetMonth - 1]} ${budgetYear}`} size="md">
        <div className="space-y-4">
          <SelectWithCreate
            label="Kategori"
            options={expenseCategoryOptions}
            value={budgetNewItem.categoryId}
            onChange={e => setBudgetNewItem(p => ({ ...p, categoryId: e.target.value }))}
            onClickCreate={() => setQcCategory(true)}
            createTooltip="Buat kategori baru"
          />
          <div className="flex gap-2">
            <div className="flex-1">
              <Input label="Batas (Rp)" type="number" placeholder="1000000" value={budgetNewItem.limit}
                onChange={e => setBudgetNewItem(p => ({ ...p, limit: e.target.value }))} />
            </div>
            <div className="flex items-end pb-0.5">
              <Button variant="secondary" size="md" onClick={handleBudgetAddItem}><Plus size={16} /> Tambah</Button>
            </div>
          </div>
          {budgetItems.length > 0 && (
            <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--bg-base)', boxShadow: 'var(--shadow-sunken)' }}>
              {budgetItems.map(item => (
                <div key={item.categoryId} className="flex items-center justify-between text-sm gap-2">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {expenseCategories?.find(c => c.id === item.categoryId)?.name || item.categoryId}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold font-mono-finance" style={{ color: 'var(--text-primary)' }}>{formatCurrency(item.limit)}</span>
                    <button
                      onClick={() => setBudgetItems(prev => prev.filter(i => i.categoryId !== item.categoryId))}
                      className="p-1 rounded-lg transition-colors"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger-from)' }}
                      onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)' }}
                      title="Hapus item"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => setShowBudgetModal(false)}>Batal</Button>
            <Button type="button" variant="primary" className="flex-1" loading={upsertBudgetMutation.isPending}
              onClick={() => { if (!budgetItems.length) return toast.error('Tambah minimal 1 kategori'); upsertBudgetMutation.mutate({ month: budgetMonth, year: budgetYear, items: budgetItems }) }}>
              Simpan
            </Button>
          </div>
        </div>
      </Modal>

      {/* Tambah Tagihan */}
      <Modal open={showBillModal} onClose={() => { setShowBillModal(false); billReset() }} title="Tambah Tagihan">
        <form onSubmit={billSubmit(d => createBillMutation.mutate(d))} className="space-y-4">
          <Input label="Nama Tagihan" placeholder="Internet, Listrik, dll" error={billErrors.name?.message} {...billReg('name')} />
          <Input label="Nominal" type="number" placeholder="350000" error={billErrors.amount?.message} {...billReg('amount')} />
          <Input label="Tanggal Jatuh Tempo" type="datetime-local" error={billErrors.dueDate?.message} {...billReg('dueDate')} />
          <div className="grid grid-cols-2 gap-3">
            <SelectWithCreate label="Kategori" options={categoryOptions} onClickCreate={() => setQcCategory(true)} createTooltip="Buat kategori baru" {...billReg('categoryId')} />
            <SelectWithCreate label="Akun Pembayaran" options={accountOptions} onClickCreate={() => setQcAccount(true)} createTooltip="Buat akun baru" {...billReg('accountId')} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowBillModal(false); billReset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createBillMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Bayar Tagihan */}
      <Modal open={!!billPayModal} onClose={() => setBillPayModal(null)} title={`Bayar: ${selectedBill?.name}`} size="sm">
        <div className="space-y-4">
          <Input label="Nominal Dibayar" type="number" value={billAmountPaid} onChange={e => setBillAmountPaid(e.target.value)} />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setBillPayModal(null)}>Batal</Button>
            <Button variant="success" className="flex-1" loading={payBillMutation.isPending}
              onClick={() => payBillMutation.mutate({ id: billPayModal!, data: { paidAt: new Date().toISOString(), amountPaid: billAmountPaid } })}>
              <CheckCircle size={16} /> Konfirmasi Bayar
            </Button>
          </div>
        </div>
      </Modal>

      {/* Tambah Berulang */}
      <Modal open={showRecurringModal} onClose={() => { setShowRecurringModal(false); recReset() }} title="Tambah Aturan Berulang">
        <form onSubmit={recSubmit(d => createRecurringMutation.mutate(d))} className="space-y-4">
          <Input label="Nama" placeholder="Gaji Bulanan, Cicilan, dll" error={recErrors.name?.message} {...recReg('name')} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Tipe" options={[{ value: 'EXPENSE', label: 'Pengeluaran' }, { value: 'INCOME', label: 'Pemasukan' }]} {...recReg('type')} />
            <Input label="Nominal" type="number" placeholder="1000000" error={recErrors.amount?.message} {...recReg('amount')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Jadwal" options={[{ value: 'DAILY', label: 'Harian' }, { value: 'WEEKLY', label: 'Mingguan' }, { value: 'MONTHLY', label: 'Bulanan' }, { value: 'YEARLY', label: 'Tahunan' }]} {...recReg('schedule')} />
            <Input label="Nilai Jadwal" placeholder="1 (tanggal/hari ke-)" {...recReg('scheduleValue')} />
          </div>
          <SelectWithCreate label="Akun" options={accountOptions} onClickCreate={() => setQcAccount(true)} createTooltip="Buat akun baru" error={recErrors.accountId?.message}
            {...recReg('accountId')} />
          <SelectWithCreate label="Kategori" options={categoryOptions} onClickCreate={() => setQcCategory(true)} createTooltip="Buat kategori baru" {...recReg('categoryId')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowRecurringModal(false); recReset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createRecurringMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Tambah Hutang/Piutang */}
      <Modal open={showDebtModal} onClose={() => { setShowDebtModal(false); debtReset() }} title="Tambah Hutang/Piutang">
        <form onSubmit={debtSubmit(d => createDebtMutation.mutate(d))} className="space-y-4">
          <Select label="Tipe" options={[{ value: 'DEBT', label: 'Hutang (saya berhutang)' }, { value: 'RECEIVABLE', label: 'Piutang (saya menagih)' }]} {...debtReg('type')} />
          <Input label="Nama Orang" placeholder="Nama peminjam/pemberi" error={debtErrors.personName?.message} {...debtReg('personName')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Total" type="number" placeholder="2000000" error={debtErrors.amountTotal?.message} {...debtReg('amountTotal')} />
            <Input label="Sisa" type="number" placeholder="2000000" error={debtErrors.amountRemaining?.message} {...debtReg('amountRemaining')} />
          </div>
          <Input label="Jatuh Tempo (opsional)" type="date" {...debtReg('dueDate')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowDebtModal(false); debtReset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createDebtMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Catat Pembayaran Hutang */}
      <Modal open={!!debtPayModal} onClose={() => setDebtPayModal(null)} title="Catat Pembayaran" size="sm">
        <div className="space-y-4">
          <Input label="Jumlah Dibayar" type="number" placeholder="500000" value={debtPayAmount} onChange={e => setDebtPayAmount(e.target.value)} />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setDebtPayModal(null)}>Batal</Button>
            <Button variant="primary" className="flex-1" loading={debtPaymentMutation.isPending}
              onClick={() => debtPaymentMutation.mutate({ id: debtPayModal!, amountPaid: debtPayAmount })}>
              Simpan
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Quick Creates ─────────────────────────────────────────────────── */}
      <QuickCreateAccount
        open={qcAccount}
        onClose={() => setQcAccount(false)}
        onCreated={(account) => {
          txnSetValue('accountId', account.id)
          billSetValue('accountId', account.id)
          recSetValue('accountId', account.id)
        }}
      />
      <QuickCreateCategory
        open={qcCategory}
        onClose={() => setQcCategory(false)}
        onCreated={(cat) => {
          txnSetValue('categoryId', cat.id)
          billSetValue('categoryId', cat.id)
          recSetValue('categoryId', cat.id)
          setBudgetNewItem(p => ({ ...p, categoryId: cat.id }))
        }}
      />
      <QuickCreateTag
        open={qcTag}
        onClose={() => setQcTag(false)}
        onCreated={(tag) => setSelectedTagIds(prev => [...prev, tag.id])}
      />
    </div>
  )
}
