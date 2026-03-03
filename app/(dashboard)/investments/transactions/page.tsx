'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Trash2 } from 'lucide-react'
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
import { SkeletonRow } from '@/components/ui/Skeleton'
import { investmentsService } from '@/services/investments.service'
import { accountsService } from '@/services/accounts.service'
import { formatCurrency, formatRelative } from '@/lib/utils'
import type { InvestTxnType } from '@/types'
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateAccount } from '@/components/ui/QuickCreateAccount'
import { QuickCreateAsset } from '@/components/ui/QuickCreateAsset'

const txnColors: Record<InvestTxnType, string> = {
  BUY: 'var(--success-gradient)', SELL: 'var(--danger-gradient)',
  DIVIDEND: 'var(--info-gradient)', FEE: 'var(--warning-gradient)',
  DEPOSIT: 'var(--primary-gradient)', WITHDRAW: 'var(--danger-gradient)',
}

const schema = z.object({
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
type FormData = z.infer<typeof schema>

export default function InvestTransactionsPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [qcAsset, setQcAsset] = useState(false)
  const [qcAccount, setQcAccount] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['invest-txn', typeFilter, page],
    queryFn: () => investmentsService.listTransactions({ type: typeFilter || undefined, page, limit: 20 }),
  })
  const { data: assets } = useQuery({ queryKey: ['invest-assets'], queryFn: investmentsService.listAssets })
  const { data: accounts } = useQuery({ queryKey: ['accounts'], queryFn: () => accountsService.list({ archived: false }) })

  const createMutation = useMutation({
    mutationFn: investmentsService.createTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invest-txn'] })
      qc.invalidateQueries({ queryKey: ['invest-holdings'] })
      toast.success('Transaksi ditambahkan!')
      setShowModal(false)
      reset()
    },
  })
  const deleteMutation = useMutation({
    mutationFn: investmentsService.deleteTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invest-txn'] })
      qc.invalidateQueries({ queryKey: ['invest-holdings'] })
      toast.success('Dihapus!')
    },
  })

  const { register, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'BUY', occurredAt: new Date().toISOString().slice(0, 16), exchangeRate: '1' },
  })

  const txnType = watch('type')
  const selectedAssetId = watch('assetId')

  // Find selected asset to determine if it's a foreign currency asset
  const selectedAsset = assets?.find(a => a.id === selectedAssetId)
  const assetCurrency = selectedAsset?.currency || 'IDR'
  const isForeignCurrency = assetCurrency !== 'IDR'

  const assetOptions = [{ value: '', label: '— Pilih Aset —' }, ...(assets?.map(a => ({ value: a.id, label: `${a.symbol} - ${a.name} (${a.currency})` })) || [])]
  const accountOptions = [{ value: '', label: '— Pilih Akun —' }, ...(accounts?.map(a => ({ value: a.id, label: a.name })) || [])]
  const isBuySell = ['BUY', 'SELL'].includes(txnType)

  function onSubmit(d: FormData) {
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
    createMutation.mutate(payload as Parameters<typeof investmentsService.createTransaction>[0])
  }

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Transaksi Investasi" subtitle={`${data?.pagination?.total || 0} total transaksi`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <select
            className="h-10 px-4 text-sm rounded-xl outline-none cursor-pointer"
            style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: 'var(--text-primary)' }}
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
          >
            <option value="">Semua Tipe</option>
            {['BUY', 'SELL', 'DIVIDEND', 'FEE', 'DEPOSIT', 'WITHDRAW'].map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <div className="flex-1" />
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tambah
          </Button>
        </div>

        <Card padding="none">
          <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
            {/* Header — desktop only */}
            <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3">
              {['Aset', 'Tipe', 'Tanggal', 'Nilai', ''].map(h => (
                <span key={h} className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</span>
              ))}
            </div>
            {isLoading ? (
              <div className="px-5">{[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}</div>
            ) : data?.transactions?.map((txn, idx) => {
              const currency = txn.currency || txn.asset?.currency || 'IDR'
              const totalValue = txn.units && txn.pricePerUnit
                ? parseFloat(txn.units) * parseFloat(txn.pricePerUnit)
                : parseFloat(txn.netAmount || '0')
              const amountIDR = txn.amountInBaseCurrency ? parseFloat(txn.amountInBaseCurrency) : null
              const isFx = currency !== 'IDR'
              return (
                <motion.div
                  key={txn.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex md:grid md:grid-cols-[2fr_1fr_1fr_1fr_auto] items-center gap-3 md:gap-4 px-4 md:px-5 py-3.5"
                >
                  {/* Aset */}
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
                  {/* Tipe — desktop only */}
                  <div className="hidden md:block">
                    <Badge variant={txn.type === 'BUY' ? 'income' : txn.type === 'SELL' ? 'expense' : txn.type === 'DIVIDEND' ? 'info' : 'warning'}>
                      {txn.type}
                    </Badge>
                  </div>
                  {/* Tanggal — desktop only */}
                  <span className="hidden md:block text-xs" style={{ color: 'var(--text-muted)' }}>{formatRelative(txn.occurredAt)}</span>
                  {/* Nilai */}
                  <div className="shrink-0 text-right">
                    <span className="text-sm font-bold font-mono-finance block" style={{ color: txn.type === 'BUY' ? 'var(--danger-from)' : 'var(--success-from)' }}>
                      {formatCurrency(totalValue, currency)}
                    </span>
                    {isFx && amountIDR !== null && (
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        ≈ {formatCurrency(amountIDR, 'IDR')}
                      </span>
                    )}
                  </div>
                  {/* Delete */}
                  <button className="p-1.5 rounded-lg hover:bg-red-50 shrink-0" style={{ color: 'var(--text-muted)' }}
                    onClick={() => deleteMutation.mutate(txn.id)}>
                    <Trash2 size={13} />
                  </button>
                </motion.div>
              )
            })}
            {!isLoading && !data?.transactions?.length && (
              <p className="text-sm text-center py-12" style={{ color: 'var(--text-muted)' }}>Belum ada transaksi investasi</p>
            )}
          </div>
        </Card>

        {/* Pagination */}
        {data && data.pagination.totalPages > 1 && (
          <div className="flex justify-center items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹ Prev</Button>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {page} / {data.pagination.totalPages}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))} disabled={page === data.pagination.totalPages}>Next ›</Button>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => { setShowModal(false); reset() }} title="Tambah Transaksi Investasi">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Select label="Tipe" options={['BUY', 'SELL', 'DIVIDEND', 'FEE', 'DEPOSIT', 'WITHDRAW'].map(t => ({ value: t, label: t }))} {...register('type')} />
          <SelectWithCreate label="Aset" options={assetOptions} onClickCreate={() => setQcAsset(true)} createTooltip="Tambah aset baru" {...register('assetId')} />
          <Input label="Tanggal" type="datetime-local" error={errors.occurredAt?.message} {...register('occurredAt')} />

          {isBuySell && (
            <div className="grid grid-cols-3 gap-3">
              <Input label="Unit" type="number" placeholder="10" step="any" {...register('units')} />
              <Input label="Harga/Unit" type="number" placeholder="150.50" step="any" {...register('pricePerUnit')} />
              <Input label="Fee" type="number" placeholder="0" step="any" {...register('feeAmount')} />
            </div>
          )}

          {!isBuySell && (
            <Input label="Net Amount" type="number" placeholder="50.00" step="any" {...register('netAmount')} />
          )}

          {/* Exchange Rate — hanya tampil jika aset non-IDR */}
          {isForeignCurrency && (
            <div>
              <Input
                label={`Kurs ke IDR (1 ${assetCurrency} = ? IDR)`}
                type="number"
                placeholder="16200"
                step="any"
                {...register('exchangeRate')}
              />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Contoh: jika 1 {assetCurrency} = 16.200 IDR, isi 16200
              </p>
            </div>
          )}

          <SelectWithCreate label="Akun Kas (opsional)" options={accountOptions} onClickCreate={() => setQcAccount(true)} createTooltip="Buat akun baru" {...register('cashAccountId')} />
          <Input label="Catatan" placeholder="Opsional..." {...register('note')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowModal(false); reset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Quick Create Modals */}
      <QuickCreateAsset
        open={qcAsset}
        onClose={() => setQcAsset(false)}
        onCreated={(asset) => setValue('assetId', asset.id)}
      />
      <QuickCreateAccount
        open={qcAccount}
        onClose={() => setQcAccount(false)}
        onCreated={(account) => setValue('cashAccountId', account.id)}
      />
    </div>
  )
}
