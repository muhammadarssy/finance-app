'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Plus, Trash2, TrendingUp, TrendingDown, RefreshCw,
  Bell, BellOff, DollarSign, PiggyBank,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { SkeletonCard, SkeletonRow } from '@/components/ui/Skeleton'
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateAsset } from '@/components/ui/QuickCreateAsset'
import { QuickCreateAccount } from '@/components/ui/QuickCreateAccount'
import { investmentsService } from '@/services/investments.service'
import { accountsService } from '@/services/accounts.service'
import { formatCurrency, formatRelative } from '@/lib/utils'
import type { AssetType, InvestTxnType, DividendSummary } from '@/types'

// ── Color maps ───────────────────────────────────────────────────────────────
const assetTypeColors: Record<AssetType, string> = {
  STOCK: 'var(--primary-gradient)',
  CRYPTO: 'var(--warning-gradient)',
  GOLD: 'linear-gradient(135deg, #F59E0B, #B45309)',
  FUND: 'var(--success-gradient)',
  OTHER: 'var(--secondary-gradient)',
}

const txnColors: Record<InvestTxnType, string> = {
  BUY: 'var(--success-gradient)', SELL: 'var(--danger-gradient)',
  DIVIDEND: 'var(--info-gradient)', FEE: 'var(--warning-gradient)',
  DEPOSIT: 'var(--primary-gradient)', WITHDRAW: 'var(--danger-gradient)',
}

// ── Schema ───────────────────────────────────────────────────────────────────
const txnSchema = z.object({
  type: z.enum(['BUY', 'SELL', 'DIVIDEND', 'FEE', 'DEPOSIT', 'WITHDRAW']),
  assetId: z.string().optional(),
  occurredAt: z.string().min(1),
  units: z.string().optional(),
  pricePerUnit: z.string().optional(),
  feeAmount: z.string().optional(),
  netAmount: z.string().optional(),
  exchangeRate: z.string().optional(),
  cashAccountId: z.string().optional(),
  note: z.string().optional(),
})
type TxnForm = z.infer<typeof txnSchema>

const assetSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  symbol: z.string().min(1, 'Symbol wajib diisi'),
  assetType: z.enum(['STOCK', 'CRYPTO', 'GOLD', 'FUND', 'OTHER']),
  currency: z.string().min(1),
})
type AssetForm = z.infer<typeof assetSchema>

// ── Tab ──────────────────────────────────────────────────────────────────────
type Tab = 'holdings' | 'transactions' | 'watchlist' | 'assets' | 'dividend'
const TABS: { key: Tab; label: string }[] = [
  { key: 'holdings', label: 'Holdings' },
  { key: 'transactions', label: 'Transaksi' },
  { key: 'dividend', label: 'Dividen' },
  { key: 'watchlist', label: 'Watchlist' },
  { key: 'assets', label: 'Aset' },
]

// ── Page ─────────────────────────────────────────────────────────────────────
export default function InvestmentsPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('holdings')

  const [showTxnModal, setShowTxnModal] = useState(false)
  const [showAssetModal, setShowAssetModal] = useState(false)
  const [showWatchModal, setShowWatchModal] = useState(false)
  const [showAlertModal, setShowAlertModal] = useState(false)
  const [qcAsset, setQcAsset] = useState(false)
  const [qcAccount, setQcAccount] = useState(false)

  const [selectedWatchAsset, setSelectedWatchAsset] = useState('')
  const [alertForm, setAlertForm] = useState({ assetId: '', condition: 'ABOVE', targetPrice: '' })
  const [typeFilter, setTypeFilter] = useState('')
  const [txnPage, setTxnPage] = useState(1)

  // ── Queries ─────────────────────────────────────────────────────────────
  const { data: portfolio, isLoading: loadingPortfolio } = useQuery({
    queryKey: ['portfolio'],
    queryFn: investmentsService.getPortfolio,
  })
  const { data: holdings, isLoading: loadingHoldings } = useQuery({
    queryKey: ['invest-holdings'],
    queryFn: () => investmentsService.listHoldings(),
  })
  const { data: assets, isLoading: loadingAssets } = useQuery({
    queryKey: ['invest-assets'],
    queryFn: investmentsService.listAssets,
  })
  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsService.list({ archived: false }),
  })
  const { data: txnData, isLoading: loadingTxn } = useQuery({
    queryKey: ['invest-txn', typeFilter, txnPage],
    queryFn: () => investmentsService.listTransactions({ type: typeFilter || undefined, page: txnPage, limit: 20 }),
    enabled: tab === 'transactions',
  })
  const { data: watchlist, isLoading: loadingWatchlist } = useQuery({
    queryKey: ['watchlist'],
    queryFn: investmentsService.listWatchlist,
    enabled: tab === 'watchlist',
  })
  const { data: alerts } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => investmentsService.listAlerts(),
    enabled: tab === 'watchlist',
  })
  const { data: dividendData, isLoading: loadingDividend } = useQuery({
    queryKey: ['invest-dividends'],
    queryFn: () => investmentsService.getDividendSummary(),
    enabled: tab === 'dividend',
  })

  // ── Mutations ────────────────────────────────────────────────────────────
  const rebuildMutation = useMutation({
    mutationFn: investmentsService.rebuildHoldings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invest-holdings'] })
      qc.invalidateQueries({ queryKey: ['portfolio'] })
      toast.success('Holdings di-rebuild!')
    },
  })
  const createTxnMutation = useMutation({
    mutationFn: investmentsService.createTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invest-txn'] })
      qc.invalidateQueries({ queryKey: ['invest-holdings'] })
      qc.invalidateQueries({ queryKey: ['portfolio'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Transaksi ditambahkan!')
      setShowTxnModal(false)
      txnReset()
    },
    onError: () => toast.error('Gagal menambah transaksi'),
  })
  const deleteTxnMutation = useMutation({
    mutationFn: investmentsService.deleteTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invest-txn'] })
      qc.invalidateQueries({ queryKey: ['invest-holdings'] })
      qc.invalidateQueries({ queryKey: ['portfolio'] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Transaksi dihapus')
    },
  })
  const createAssetMutation = useMutation({
    mutationFn: investmentsService.createAsset,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invest-assets'] })
      toast.success('Aset ditambahkan!')
      setShowAssetModal(false)
      assetReset()
    },
    onError: () => toast.error('Gagal menambah aset'),
  })
  const deleteAssetMutation = useMutation({
    mutationFn: investmentsService.deleteAsset,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invest-assets'] }); toast.success('Aset dihapus') },
  })
  const addWatchMutation = useMutation({
    mutationFn: investmentsService.addWatchlist,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['watchlist'] })
      toast.success('Ditambahkan ke watchlist!')
      setShowWatchModal(false)
      setSelectedWatchAsset('')
    },
  })
  const removeWatchMutation = useMutation({
    mutationFn: investmentsService.removeWatchlist,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['watchlist'] }); toast.success('Dihapus dari watchlist') },
  })
  const createAlertMutation = useMutation({
    mutationFn: investmentsService.createAlert,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      toast.success('Alert dibuat!')
      setShowAlertModal(false)
      setAlertForm({ assetId: '', condition: 'ABOVE', targetPrice: '' })
    },
  })
  const deleteAlertMutation = useMutation({
    mutationFn: investmentsService.deleteAlert,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['alerts'] }); toast.success('Alert dihapus') },
  })
  const toggleAlertMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => investmentsService.updateAlert(id, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  })

  // ── Forms ────────────────────────────────────────────────────────────────
  const {
    register: txnReg, handleSubmit: txnSubmit, watch: txnWatch,
    reset: txnReset, setValue: txnSetValue, formState: { errors: txnErrors },
  } = useForm<TxnForm>({
    resolver: zodResolver(txnSchema),
    defaultValues: { type: 'BUY', occurredAt: new Date().toISOString().slice(0, 16), exchangeRate: '1' },
  })
  const txnType = txnWatch('type')
  const selectedAssetId = txnWatch('assetId')
  const isBuySell = ['BUY', 'SELL'].includes(txnType)

  // Determine if selected asset is foreign currency
  const selectedAsset = assets?.find(a => a.id === selectedAssetId)
  const assetCurrency = selectedAsset?.currency || 'IDR'
  const isForeignCurrency = assetCurrency !== 'IDR'

  // Reset exchangeRate when asset changes:
  // - Non-IDR: kosongkan supaya user wajib isi kurs yang benar
  // - IDR: set ke '1' (tidak perlu konversi)
  useEffect(() => {
    if (selectedAssetId) {
      txnSetValue('exchangeRate', isForeignCurrency ? '' : '1')
    }
  }, [selectedAssetId, isForeignCurrency])

  const {
    register: assetReg, handleSubmit: assetSubmit,
    reset: assetReset, formState: { errors: assetErrors },
  } = useForm<AssetForm>({
    resolver: zodResolver(assetSchema),
    defaultValues: { assetType: 'STOCK', currency: 'USD' },
  })

  // ── Options ──────────────────────────────────────────────────────────────
  const assetOptions = [
    { value: '', label: '— Pilih Aset —' },
    ...(assets?.map(a => ({ value: a.id, label: `${a.symbol} - ${a.name} (${a.currency})` })) || []),
  ]
  const accountOptions = [
    { value: '', label: '— Pilih Akun —' },
    ...(accounts?.map(a => ({ value: a.id, label: a.name })) || []),
  ]

  // ── Form submit handler ───────────────────────────────────────────────────
  function handleTxnSubmit(d: TxnForm) {
    // Validasi: aset non-IDR wajib isi kurs
    if (isForeignCurrency && (!d.exchangeRate || parseFloat(d.exchangeRate) <= 0)) {
      toast.error(`Kurs ke IDR wajib diisi untuk aset ${assetCurrency}`)
      return
    }

    const payload: Record<string, unknown> = {
      type: d.type,
      assetId: d.assetId || undefined,
      occurredAt: new Date(d.occurredAt).toISOString(),
      cashAccountId: d.cashAccountId || undefined,
      note: d.note || undefined,
      exchangeRate: d.exchangeRate ? parseFloat(d.exchangeRate) : 1,
    }
    if (isBuySell) {
      payload.units = d.units ? parseFloat(d.units) : undefined
      payload.pricePerUnit = d.pricePerUnit ? parseFloat(d.pricePerUnit) : undefined
      payload.feeAmount = d.feeAmount ? parseFloat(d.feeAmount) : 0
    }
    if (d.netAmount) {
      payload.netAmount = parseFloat(d.netAmount)
    }
    createTxnMutation.mutate(payload as Parameters<typeof investmentsService.createTransaction>[0])
  }

  // ── Portfolio metrics ────────────────────────────────────────────────────
  const totalValue = parseFloat(portfolio?.totalValue || '0')
  const totalCostBasis = parseFloat(portfolio?.totalCostBasis || '0')
  const unrealizedPL = parseFloat(portfolio?.unrealizedPL || '0')
  const isProfit = unrealizedPL >= 0

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Investasi" subtitle="Portofolio & aset investasi" />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">

        {/* ── Portfolio Hero ─────────────────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div
            className="rounded-2xl p-6 text-white"
            style={{ background: 'var(--secondary-gradient)', boxShadow: 'var(--shadow-raised)' }}
          >
            <p className="text-sm opacity-80 mb-1">Total Investasi — Harga Beli (IDR)</p>
            {loadingPortfolio ? (
              <div className="h-10 w-48 rounded-lg bg-white/20 animate-pulse mb-4" />
            ) : (
              <p className="text-4xl font-bold font-mono-finance mb-4">
                {formatCurrency(totalValue, 'IDR')}
              </p>
            )}
            <div className="flex gap-8 flex-wrap">
              <div>
                <p className="text-xs opacity-70">Total Diinvestasikan</p>
                <p className="text-lg font-semibold font-mono-finance">
                  {formatCurrency(totalCostBasis, 'IDR')}
                </p>
              </div>
              <div>
                <p className="text-xs opacity-70">Unrealized P&L</p>
                <p className="text-lg font-semibold font-mono-finance">
                  {unrealizedPL === 0 ? '—' : `${isProfit ? '+' : ''}${formatCurrency(unrealizedPL, 'IDR')}`}
                </p>
              </div>
              {portfolio?.realizedPL && parseFloat(portfolio.realizedPL) > 0 && (
                <div>
                  <p className="text-xs opacity-70">Realized (SELL)</p>
                  <p className="text-lg font-semibold font-mono-finance">
                    {formatCurrency(parseFloat(portfolio.realizedPL), 'IDR')}
                  </p>
                </div>
              )}
            </div>
            {portfolio?.note && (
              <p className="text-[10px] opacity-50 mt-3">{portfolio.note}</p>
            )}
          </div>
        </motion.div>

        {/* ── Tab Bar ────────────────────────────────────────────────────── */}
        <div
          className="flex items-center gap-1 p-1 rounded-xl"
          style={{ background: 'var(--bg-sunken)' }}
        >
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="flex-1 text-sm font-medium py-2 px-3 rounded-lg transition-all duration-200"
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

        {/* ── Tab: Holdings ──────────────────────────────────────────────── */}
        {tab === 'holdings' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Holdings ({holdings?.length || 0})
              </h2>
              <div className="flex gap-2">
                <Button
                  variant="secondary" size="sm"
                  loading={rebuildMutation.isPending}
                  onClick={() => rebuildMutation.mutate()}
                >
                  <RefreshCw size={14} /> Rebuild
                </Button>
                <Button variant="primary" size="sm" onClick={() => setShowTxnModal(true)}>
                  <Plus size={14} /> Transaksi
                </Button>
              </div>
            </div>

            {loadingHoldings ? (
              [...Array(3)].map((_, i) => <SkeletonCard key={i} />)
            ) : holdings?.length ? (
              holdings.map((holding, idx) => {
                const currency = holding.asset?.currency || 'IDR'
                const costBasis = holding.costBasis ?? (parseFloat(holding.unitsTotal) * parseFloat(holding.avgBuyPrice))
                return (
                  <motion.div
                    key={holding.assetId}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card hoverable>
                      <div className="flex items-center gap-4">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0"
                          style={{
                            background: assetTypeColors[holding.asset?.assetType as AssetType] || 'var(--info-gradient)',
                            boxShadow: 'var(--shadow-flat)',
                          }}
                        >
                          {holding.asset?.symbol?.slice(0, 3)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{holding.asset?.name}</p>
                            <Badge variant="info">{holding.asset?.assetType}</Badge>
                            {currency !== 'IDR' && <Badge variant="warning">{currency}</Badge>}
                          </div>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {holding.unitsTotal} unit · Avg: {formatCurrency(parseFloat(holding.avgBuyPrice), currency)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold font-mono-finance" style={{ color: 'var(--text-primary)' }}>
                            {formatCurrency(costBasis, currency)}
                          </p>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Cost basis</p>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                )
              })
            ) : (
              <div className="text-center py-14" style={{ color: 'var(--text-muted)' }}>
                <TrendingUp size={40} strokeWidth={1} className="mx-auto mb-3" />
                <p className="text-sm">Belum ada holdings</p>
                <p className="text-xs mt-1">Tambah transaksi BUY untuk mulai</p>
                <Button variant="primary" size="sm" className="mt-4" onClick={() => setShowTxnModal(true)}>
                  <Plus size={14} /> Tambah Transaksi
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Transaksi ─────────────────────────────────────────────── */}
        {tab === 'transactions' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <select
                className="h-10 px-4 text-sm rounded-xl outline-none cursor-pointer"
                style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: 'var(--text-primary)' }}
                value={typeFilter}
                onChange={e => { setTypeFilter(e.target.value); setTxnPage(1) }}
              >
                <option value="">Semua Tipe</option>
                {['BUY', 'SELL', 'DIVIDEND', 'FEE', 'DEPOSIT', 'WITHDRAW'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <div className="flex-1" />
              <Button variant="primary" size="sm" onClick={() => setShowTxnModal(true)}>
                <Plus size={14} /> Tambah
              </Button>
            </div>

            <Card padding="none">
              <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3">
                  {['Aset', 'Tipe', 'Tanggal', 'Nilai', ''].map((h, i) => (
                    <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</span>
                  ))}
                </div>

                {loadingTxn ? (
                  <div className="px-5">{[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}</div>
                ) : txnData?.transactions?.map((txn, idx) => {
                  const currency = txn.currency || txn.asset?.currency || 'IDR'
                  const totalValue = txn.units && txn.pricePerUnit
                    ? parseFloat(txn.units) * parseFloat(txn.pricePerUnit)
                    : parseFloat(txn.netAmount || '0')
                  const amountIDR = txn.amountInBaseCurrency ? parseFloat(txn.amountInBaseCurrency) : null
                  const isFx = currency !== 'IDR'
                  return (
                    <motion.div
                      key={txn.id}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="flex md:grid md:grid-cols-[2fr_1fr_1fr_1fr_auto] items-center gap-3 md:gap-4 px-4 md:px-5 py-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-none">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ background: txnColors[txn.type as InvestTxnType], boxShadow: 'var(--shadow-flat)' }}
                        >
                          {txn.asset?.symbol?.slice(0, 3) || '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                            {txn.asset?.name || 'Tidak diketahui'}
                          </p>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {txn.units && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{txn.units} unit</span>}
                            <span className="md:hidden">
                              <Badge variant={txn.type === 'BUY' ? 'income' : txn.type === 'SELL' ? 'expense' : txn.type === 'DIVIDEND' ? 'info' : 'warning'}>
                                {txn.type}
                              </Badge>
                            </span>
                            <span className="md:hidden text-xs" style={{ color: 'var(--text-muted)' }}>{formatRelative(txn.occurredAt)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="hidden md:block">
                        <Badge variant={txn.type === 'BUY' ? 'income' : txn.type === 'SELL' ? 'expense' : txn.type === 'DIVIDEND' ? 'info' : 'warning'}>
                          {txn.type}
                        </Badge>
                      </div>
                      <span className="hidden md:block text-xs" style={{ color: 'var(--text-muted)' }}>{formatRelative(txn.occurredAt)}</span>
                      <div className="shrink-0 text-right">
                        <span className="text-sm font-bold font-mono-finance block" style={{ color: txn.type === 'BUY' ? 'var(--danger-from)' : 'var(--success-from)' }}>
                          {formatCurrency(totalValue, currency)}
                        </span>
                        {isFx && amountIDR !== null && (
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>≈ {formatCurrency(amountIDR, 'IDR')}</span>
                        )}
                      </div>
                      <button
                        className="p-1.5 rounded-lg hover:bg-red-50 shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                        onClick={() => deleteTxnMutation.mutate(txn.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </motion.div>
                  )
                })}

                {!loadingTxn && !txnData?.transactions?.length && (
                  <div className="text-center py-14" style={{ color: 'var(--text-muted)' }}>
                    <p className="text-sm">Belum ada transaksi investasi</p>
                    <Button variant="primary" size="sm" className="mt-4" onClick={() => setShowTxnModal(true)}>
                      <Plus size={14} /> Tambah
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            {txnData && txnData.pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setTxnPage(p => Math.max(1, p - 1))} disabled={txnPage === 1}>‹ Prev</Button>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{txnPage} / {txnData.pagination.totalPages}</span>
                <Button variant="ghost" size="sm" onClick={() => setTxnPage(p => Math.min(txnData.pagination.totalPages, p + 1))} disabled={txnPage === txnData.pagination.totalPages}>Next ›</Button>
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Dividen ───────────────────────────────────────────────── */}
        {tab === 'dividend' && (
          <div className="space-y-4">
            {/* Summary hero */}
            {loadingDividend ? (
              <SkeletonCard />
            ) : dividendData ? (
              <>
                <Card>
                  <div className="flex items-center gap-3 mb-1">
                    <PiggyBank size={18} style={{ color: 'var(--success-from)' }} />
                    <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Total Dividen Diterima</p>
                  </div>
                  <p className="text-3xl font-bold font-mono-finance mt-1" style={{ color: 'var(--success-from)' }}>
                    {formatCurrency(parseFloat(dividendData.total))}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{dividendData.count} transaksi dividen</p>
                </Card>

                {/* By asset */}
                {dividendData.byAsset.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Per Aset</p>
                    {dividendData.byAsset.map((item, idx) => {
                      const totalNum = parseFloat(dividendData.total)
                      const pct = totalNum > 0 ? (parseFloat(item.total) / totalNum) * 100 : 0
                      return (
                        <motion.div key={item.assetId} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}>
                          <Card>
                            <div className="flex items-center gap-3">
                              <div
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                                style={{ background: 'var(--success-gradient)', boxShadow: 'var(--shadow-flat)' }}
                              >
                                {item.assetSymbol.slice(0, 3)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{item.assetName}</p>
                                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.count} kali · {pct.toFixed(1)}% dari total</p>
                              </div>
                              <p className="text-sm font-bold font-mono-finance" style={{ color: 'var(--success-from)' }}>
                                +{formatCurrency(parseFloat(item.total))}
                              </p>
                            </div>
                          </Card>
                        </motion.div>
                      )
                    })}
                  </div>
                )}

                {/* Recent transactions */}
                {dividendData.transactions.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Riwayat Dividen</p>
                    <Card padding="none">
                      <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                        {dividendData.transactions.map((txn, idx) => (
                          <motion.div key={txn.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.02 }}
                            className="flex items-center gap-3 px-4 py-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{txn.assetName}</p>
                              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {formatRelative(txn.occurredAt)}{txn.note ? ` · ${txn.note}` : ''}
                              </p>
                            </div>
                            <p className="text-sm font-bold font-mono-finance" style={{ color: 'var(--success-from)' }}>
                              +{formatCurrency(parseFloat(txn.amount))}
                            </p>
                          </motion.div>
                        ))}
                      </div>
                    </Card>
                  </div>
                )}

                {dividendData.transactions.length === 0 && (
                  <Card>
                    <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                      <PiggyBank size={36} strokeWidth={1} className="mx-auto mb-3" />
                      <p className="text-sm">Belum ada dividen tercatat</p>
                      <p className="text-xs mt-1">Tambah transaksi dengan tipe DIVIDEND</p>
                    </div>
                  </Card>
                )}
              </>
            ) : null}
          </div>
        )}

        {/* ── Tab: Watchlist ─────────────────────────────────────────────── */}
        {tab === 'watchlist' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Watchlist ({watchlist?.length || 0})
                </h2>
                <Button variant="primary" size="sm" onClick={() => setShowWatchModal(true)}>
                  <Plus size={14} /> Tambah
                </Button>
              </div>

              {loadingWatchlist ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
                </div>
              ) : watchlist?.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {watchlist.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <Card hoverable>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                              style={{ background: 'var(--info-gradient)', boxShadow: 'var(--shadow-flat)' }}
                            >
                              {item.asset?.symbol?.slice(0, 3)}
                            </div>
                            <div>
                              <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{item.asset?.name}</p>
                              <Badge variant="info">{item.asset?.assetType}</Badge>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => { setAlertForm(p => ({ ...p, assetId: item.assetId })); setShowAlertModal(true) }}
                              className="p-1.5 rounded-lg"
                              style={{ background: 'var(--warning-soft)', color: 'var(--warning-text)' }}
                            >
                              <Bell size={13} />
                            </button>
                            <button
                              onClick={() => removeWatchMutation.mutate(item.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <Card>
                  <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>Watchlist kosong</p>
                </Card>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Price Alerts ({alerts?.length || 0})
                </h2>
                <Button variant="secondary" size="sm" onClick={() => setShowAlertModal(true)}>
                  <Bell size={14} /> Buat Alert
                </Button>
              </div>
              <div className="space-y-3">
                {alerts?.map((alert, idx) => (
                  <motion.div key={alert.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}>
                    <Card>
                      <div className="flex items-center gap-4">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ background: alert.isActive ? 'var(--warning-soft)' : 'var(--bg-sunken)', color: alert.isActive ? 'var(--warning-text)' : 'var(--text-muted)' }}
                        >
                          {alert.isActive ? <Bell size={16} /> : <BellOff size={16} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{alert.asset?.symbol}</p>
                          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {alert.condition === 'ABOVE' ? 'Di atas' : 'Di bawah'} {alert.targetPrice}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={alert.isActive ? 'income' : 'default'}>{alert.isActive ? 'Aktif' : 'Nonaktif'}</Badge>
                          <button onClick={() => toggleAlertMutation.mutate({ id: alert.id, isActive: !alert.isActive })} className="p-1.5 rounded-lg" style={{ background: 'var(--info-soft)', color: 'var(--info-text)' }}>
                            {alert.isActive ? <BellOff size={13} /> : <Bell size={13} />}
                          </button>
                          <button onClick={() => deleteAlertMutation.mutate(alert.id)} className="p-1.5 rounded-lg hover:bg-red-50" style={{ color: 'var(--text-muted)' }}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
                {!alerts?.length && (
                  <Card><p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>Belum ada alert</p></Card>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Tab: Aset ──────────────────────────────────────────────────── */}
        {tab === 'assets' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setShowAssetModal(true)}>
                <Plus size={14} /> Tambah Aset
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loadingAssets ? (
                [...Array(6)].map((_, i) => <SkeletonCard key={i} />)
              ) : assets?.map((asset, idx) => (
                <motion.div key={asset.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.05 }}>
                  <Card hoverable>
                    <div className="flex items-start gap-4">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0"
                        style={{ background: assetTypeColors[asset.assetType], boxShadow: 'var(--shadow-flat)' }}
                      >
                        {asset.symbol?.slice(0, 4)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{asset.name}</p>
                          <button onClick={() => deleteAssetMutation.mutate(asset.id)} className="p-1 rounded hover:bg-red-50 shrink-0" style={{ color: 'var(--text-muted)' }}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="info">{asset.assetType}</Badge>
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{asset.currency}</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
              {!loadingAssets && !assets?.length && (
                <div className="col-span-3 text-center py-14" style={{ color: 'var(--text-muted)' }}>
                  <DollarSign size={40} strokeWidth={1} className="mx-auto mb-3" />
                  <p className="text-sm">Belum ada aset investasi</p>
                  <Button variant="primary" size="sm" className="mt-4" onClick={() => setShowAssetModal(true)}>
                    <Plus size={14} /> Tambah Aset
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* ── Modal: Tambah Transaksi ──────────────────────────────────────────── */}
      <Modal open={showTxnModal} onClose={() => { setShowTxnModal(false); txnReset() }} title="Tambah Transaksi Investasi">
        <form onSubmit={txnSubmit(handleTxnSubmit)} className="space-y-4">
          <Select label="Tipe" options={['BUY', 'SELL', 'DIVIDEND', 'FEE', 'DEPOSIT', 'WITHDRAW'].map(t => ({ value: t, label: t }))} {...txnReg('type')} />
          <SelectWithCreate label="Aset" options={assetOptions} onClickCreate={() => setQcAsset(true)} createTooltip="Tambah aset baru" {...txnReg('assetId')} />
          <Input label="Tanggal" type="datetime-local" error={txnErrors.occurredAt?.message} {...txnReg('occurredAt')} />
          {isBuySell && (
            <div className="grid grid-cols-3 gap-3">
              <Input label="Unit" type="number" placeholder="10" step="any" {...txnReg('units')} />
              <Input label="Harga/Unit" type="number" placeholder="150.50" step="any" {...txnReg('pricePerUnit')} />
              <Input label="Fee" type="number" placeholder="0" step="any" {...txnReg('feeAmount')} />
            </div>
          )}
          {!isBuySell && (
            <Input label="Net Amount" type="number" placeholder="50.00" step="any" {...txnReg('netAmount')} />
          )}
          {isForeignCurrency && (
            <div>
              <Input
                label={`Kurs ke IDR — WAJIB (1 ${assetCurrency} = ? IDR)`}
                type="number"
                placeholder={assetCurrency === 'USD' ? 'contoh: 16200' : 'isi kurs saat transaksi'}
                step="any"
                {...txnReg('exchangeRate')}
              />
              <p className="text-xs mt-1 font-medium" style={{ color: 'var(--warning-text)' }}>
                ⚠ Isi kurs saat transaksi terjadi. Jika dikosongkan, nilai IDR tidak akan akurat.
              </p>
            </div>
          )}
          <SelectWithCreate label="Akun Kas (opsional)" options={accountOptions} onClickCreate={() => setQcAccount(true)} createTooltip="Buat akun baru" {...txnReg('cashAccountId')} />
          <Input label="Catatan" placeholder="Opsional..." {...txnReg('note')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowTxnModal(false); txnReset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createTxnMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: Tambah Aset ───────────────────────────────────────────────── */}
      <Modal open={showAssetModal} onClose={() => { setShowAssetModal(false); assetReset() }} title="Tambah Aset Investasi">
        <form onSubmit={assetSubmit(d => createAssetMutation.mutate(d))} className="space-y-4">
          <Input label="Nama Aset" placeholder="Apple Inc., Bitcoin, dll" error={assetErrors.name?.message} {...assetReg('name')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Symbol / Ticker" placeholder="AAPL, BTC" error={assetErrors.symbol?.message} {...assetReg('symbol')} />
            <Select
              label="Tipe Aset"
              options={[
                { value: 'STOCK', label: 'Saham' }, { value: 'CRYPTO', label: 'Kripto' },
                { value: 'GOLD', label: 'Emas' }, { value: 'FUND', label: 'Reksa Dana' },
                { value: 'OTHER', label: 'Lainnya' },
              ]}
              {...assetReg('assetType')}
            />
          </div>
          <Select
            label="Mata Uang"
            options={[{ value: 'USD', label: 'USD' }, { value: 'IDR', label: 'IDR' }]}
            {...assetReg('currency')}
          />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowAssetModal(false); assetReset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createAssetMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: Tambah Watchlist ──────────────────────────────────────────── */}
      <Modal open={showWatchModal} onClose={() => setShowWatchModal(false)} title="Tambah ke Watchlist" size="sm">
        <div className="space-y-4">
          <SelectWithCreate
            label="Pilih Aset"
            options={assetOptions}
            value={selectedWatchAsset}
            onChange={e => setSelectedWatchAsset(e.target.value)}
            onClickCreate={() => setQcAsset(true)}
            createTooltip="Tambah aset baru"
          />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setShowWatchModal(false)}>Batal</Button>
            <Button variant="primary" className="flex-1" loading={addWatchMutation.isPending} onClick={() => selectedWatchAsset && addWatchMutation.mutate(selectedWatchAsset)}>
              Tambah
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Modal: Price Alert ───────────────────────────────────────────────── */}
      <Modal open={showAlertModal} onClose={() => setShowAlertModal(false)} title="Buat Price Alert" size="sm">
        <div className="space-y-4">
          <SelectWithCreate
            label="Aset"
            options={assetOptions}
            value={alertForm.assetId}
            onChange={e => setAlertForm(p => ({ ...p, assetId: e.target.value }))}
            onClickCreate={() => setQcAsset(true)}
            createTooltip="Tambah aset baru"
          />
          <Select
            label="Kondisi"
            options={[{ value: 'ABOVE', label: 'Di atas harga' }, { value: 'BELOW', label: 'Di bawah harga' }]}
            value={alertForm.condition}
            onChange={e => setAlertForm(p => ({ ...p, condition: e.target.value }))}
          />
          <Input label="Target Harga" type="number" placeholder="200.00" value={alertForm.targetPrice} onChange={e => setAlertForm(p => ({ ...p, targetPrice: e.target.value }))} />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setShowAlertModal(false)}>Batal</Button>
            <Button variant="primary" className="flex-1" loading={createAlertMutation.isPending}
              onClick={() => createAlertMutation.mutate({ assetId: alertForm.assetId, condition: alertForm.condition as 'ABOVE', targetPrice: alertForm.targetPrice })}>
              Simpan
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Quick Creates ────────────────────────────────────────────────────── */}
      <QuickCreateAsset
        open={qcAsset}
        onClose={() => setQcAsset(false)}
        onCreated={(asset) => {
          txnSetValue('assetId', asset.id)
          setSelectedWatchAsset(asset.id)
          setAlertForm(p => ({ ...p, assetId: asset.id }))
        }}
      />
      <QuickCreateAccount
        open={qcAccount}
        onClose={() => setQcAccount(false)}
        onCreated={(account) => txnSetValue('cashAccountId', account.id)}
      />
    </div>
  )
}
