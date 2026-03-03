'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, HandCoins, CheckCircle, Trash2, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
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
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { debtsService } from '@/services/debts.service'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { DebtType } from '@/types'

const schema = z.object({
  type: z.enum(['DEBT', 'RECEIVABLE']),
  personName: z.string().min(1),
  amountTotal: z.string().min(1),
  amountRemaining: z.string().min(1),
  dueDate: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function DebtsPage() {
  const qc = useQueryClient()
  const [typeFilter, setTypeFilter] = useState<DebtType>('DEBT')
  const [showModal, setShowModal] = useState(false)
  const [payModal, setPayModal] = useState<string | null>(null)
  const [payAmount, setPayAmount] = useState('')

  const { data: debts, isLoading } = useQuery({
    queryKey: ['debts', typeFilter],
    queryFn: () => debtsService.list({ type: typeFilter, status: 'OPEN' }),
  })

  const createMutation = useMutation({
    mutationFn: debtsService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['debts'] }); toast.success('Berhasil ditambahkan!'); setShowModal(false); reset() },
  })
  const paymentMutation = useMutation({
    mutationFn: ({ id, amountPaid }: { id: string; amountPaid: string }) =>
      debtsService.addPayment(id, { amountPaid, paidAt: new Date().toISOString() }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['debts'] }); toast.success('Pembayaran dicatat!'); setPayModal(null) },
  })
  const closeMutation = useMutation({
    mutationFn: debtsService.close,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['debts'] }); toast.success('Hutang ditutup!') },
  })
  const deleteMutation = useMutation({
    mutationFn: debtsService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['debts'] }); toast.success('Dihapus!') },
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'DEBT' },
  })

  const totalRemaining = debts?.reduce((sum, d) => sum + parseFloat(d.amountRemaining), 0) || 0

  return (
    <div className="flex flex-col h-full">
      <Topbar title={typeFilter === 'DEBT' ? 'Hutang Saya' : 'Piutang Saya'} subtitle={`Total: ${formatCurrency(totalRemaining)}`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex rounded-xl overflow-hidden" style={{ boxShadow: 'var(--shadow-flat)' }}>
            {(['DEBT', 'RECEIVABLE'] as DebtType[]).map(t => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className="px-5 h-10 text-sm font-semibold flex items-center gap-2 transition-all"
                style={{
                  background: typeFilter === t ? 'var(--primary-gradient)' : 'var(--bg-surface)',
                  color: typeFilter === t ? '#fff' : 'var(--text-secondary)',
                }}
              >
                {t === 'DEBT' ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}
                {t === 'DEBT' ? 'Hutang' : 'Piutang'}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tambah
          </Button>
        </div>

        {/* Cards */}
        {isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : debts?.map((debt, idx) => {
          const total = parseFloat(debt.amountTotal)
          const remaining = parseFloat(debt.amountRemaining)
          const paid = total - remaining
          return (
            <motion.div key={debt.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.06 }}>
              <Card>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ background: typeFilter === 'DEBT' ? 'var(--danger-gradient)' : 'var(--success-gradient)', boxShadow: 'var(--shadow-flat)' }}
                    >
                      <HandCoins size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{debt.personName}</p>
                      {debt.dueDate && (
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Jatuh tempo: {formatDate(debt.dueDate)}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      className="p-1.5 rounded-lg text-xs"
                      style={{ background: 'var(--success-soft)', color: 'var(--success-text)' }}
                      onClick={() => { setPayModal(debt.id); setPayAmount('') }}
                    >
                      Catat Bayar
                    </button>
                    <button className="p-1.5 rounded-lg" style={{ background: 'var(--info-soft)', color: 'var(--info-text)' }}
                      onClick={() => closeMutation.mutate(debt.id)}>
                      <CheckCircle size={13} />
                    </button>
                    <button className="p-1.5 rounded-lg hover:bg-red-50" style={{ color: 'var(--text-muted)' }}
                      onClick={() => deleteMutation.mutate(debt.id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Terbayar: <span className="font-semibold" style={{ color: 'var(--success-from)' }}>{formatCurrency(paid)}</span></span>
                  <span className="text-sm font-bold font-mono-finance" style={{ color: typeFilter === 'DEBT' ? 'var(--danger-from)' : 'var(--success-from)' }}>
                    Sisa: {formatCurrency(remaining)}
                  </span>
                </div>
                <ProgressBar value={paid} max={total} showPercent={true} />
              </Card>
            </motion.div>
          )
        })}
        {!isLoading && !debts?.length && (
          <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
            <HandCoins size={40} strokeWidth={1} className="mx-auto mb-3" />
            <p className="text-sm">Tidak ada {typeFilter === 'DEBT' ? 'hutang' : 'piutang'}</p>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => { setShowModal(false); reset() }} title="Tambah Hutang/Piutang">
        <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
          <Select label="Tipe" options={[{ value: 'DEBT', label: 'Hutang (saya berhutang)' }, { value: 'RECEIVABLE', label: 'Piutang (saya menagih)' }]} {...register('type')} />
          <Input label="Nama Orang" placeholder="Nama peminjam/pemberi" error={errors.personName?.message} {...register('personName')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Total" type="number" placeholder="2000000" error={errors.amountTotal?.message} {...register('amountTotal')} />
            <Input label="Sisa" type="number" placeholder="2000000" error={errors.amountRemaining?.message} {...register('amountRemaining')} />
          </div>
          <Input label="Jatuh Tempo (opsional)" type="date" {...register('dueDate')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowModal(false); reset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!payModal} onClose={() => setPayModal(null)} title="Catat Pembayaran" size="sm">
        <div className="space-y-4">
          <Input label="Jumlah Dibayar" type="number" placeholder="500000" value={payAmount} onChange={e => setPayAmount(e.target.value)} />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setPayModal(null)}>Batal</Button>
            <Button
              variant="primary" className="flex-1" loading={paymentMutation.isPending}
              onClick={() => paymentMutation.mutate({ id: payModal!, amountPaid: payAmount })}
            >Simpan</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
