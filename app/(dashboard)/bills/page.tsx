'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Calendar, CheckCircle, Trash2, AlertCircle } from 'lucide-react'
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
import { billsService } from '@/services/bills.service'
import { accountsService } from '@/services/accounts.service'
import { categoriesService } from '@/services/categories.service'
import { formatCurrency, formatDate } from '@/lib/utils'
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateAccount } from '@/components/ui/QuickCreateAccount'
import { QuickCreateCategory } from '@/components/ui/QuickCreateCategory'

const schema = z.object({
  name: z.string().min(1),
  amount: z.string().min(1),
  dueDate: z.string().min(1),
  categoryId: z.string().optional(),
  accountId: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function BillsPage() {
  const qc = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('UNPAID')
  const [showModal, setShowModal] = useState(false)
  const [payModal, setPayModal] = useState<string | null>(null)
  const [amountPaid, setAmountPaid] = useState('')
  const [qcAccount, setQcAccount] = useState(false)
  const [qcCategory, setQcCategory] = useState(false)

  const { data: bills, isLoading } = useQuery({
    queryKey: ['bills', statusFilter],
    queryFn: () => billsService.list({ status: statusFilter || undefined }),
  })
  const { data: accounts } = useQuery({ queryKey: ['accounts'], queryFn: () => accountsService.list({ archived: false }) })
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: () => categoriesService.list({ archived: false }) })

  const createMutation = useMutation({
    mutationFn: billsService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bills'] }); toast.success('Tagihan ditambahkan!'); setShowModal(false); reset() },
  })
  const payMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { paidAt: string; amountPaid: string } }) => billsService.pay(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bills'] }); toast.success('Tagihan dibayar!'); setPayModal(null) },
  })
  const deleteMutation = useMutation({
    mutationFn: billsService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bills'] }); toast.success('Tagihan dihapus') },
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })
  const accountOptions = [{ value: '', label: '— Akun —' }, ...(accounts?.map(a => ({ value: a.id, label: a.name })) || [])]
  const categoryOptions = [{ value: '', label: '— Kategori —' }, ...(categories?.map(c => ({ value: c.id, label: c.name })) || [])]

  const selectedBill = bills?.find(b => b.id === payModal)

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Tagihan" subtitle={`${bills?.length || 0} tagihan ${statusFilter === 'UNPAID' ? 'belum dibayar' : 'lunas'}`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* Toolbar */}
        <div className="flex items-center gap-3">
          <div className="flex rounded-xl overflow-hidden" style={{ boxShadow: 'var(--shadow-flat)' }}>
            {['UNPAID', 'PAID'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className="px-4 h-10 text-sm font-semibold transition-all"
                style={{
                  background: statusFilter === s ? 'var(--primary-gradient)' : 'var(--bg-surface)',
                  color: statusFilter === s ? '#fff' : 'var(--text-secondary)',
                }}
              >
                {s === 'UNPAID' ? 'Belum Bayar' : 'Lunas'}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tambah Tagihan
          </Button>
        </div>

        {/* Bills List */}
        <Card padding="none">
          <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
            {isLoading ? (
              <div className="px-5">{[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}</div>
            ) : bills?.map((bill, idx) => {
              const dueDate = new Date(bill.dueDate)
              const daysLeft = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              const isOverdue = daysLeft < 0 && bill.status === 'UNPAID'
              const isUrgent = daysLeft >= 0 && daysLeft <= 3 && bill.status === 'UNPAID'
              return (
                <motion.div
                  key={bill.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="flex items-center gap-4 px-5 py-4"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: bill.status === 'PAID' ? 'var(--success-soft)' : isOverdue ? 'var(--danger-soft)' : isUrgent ? 'var(--warning-soft)' : 'var(--info-soft)',
                      color: bill.status === 'PAID' ? 'var(--success-text)' : isOverdue ? 'var(--danger-text)' : isUrgent ? 'var(--warning-text)' : 'var(--info-text)',
                    }}
                  >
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
                      <button
                        onClick={() => { setPayModal(bill.id); setAmountPaid(bill.amount) }}
                        className="p-1.5 rounded-lg text-xs font-semibold"
                        style={{ background: 'var(--success-soft)', color: 'var(--success-text)' }}
                      >
                        Bayar
                      </button>
                    )}
                    <button
                      className="p-1.5 rounded-lg hover:bg-red-50"
                      style={{ color: 'var(--text-muted)' }}
                      onClick={() => deleteMutation.mutate(bill.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </motion.div>
              )
            })}
            {!isLoading && !bills?.length && (
              <p className="text-sm text-center py-12" style={{ color: 'var(--text-muted)' }}>Tidak ada tagihan</p>
            )}
          </div>
        </Card>
      </div>

      {/* Create Modal */}
      <Modal open={showModal} onClose={() => { setShowModal(false); reset() }} title="Tambah Tagihan">
        <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
          <Input label="Nama Tagihan" placeholder="Internet, Listrik, dll" error={errors.name?.message} {...register('name')} />
          <Input label="Nominal" type="number" placeholder="350000" error={errors.amount?.message} {...register('amount')} />
          <Input label="Tanggal Jatuh Tempo" type="datetime-local" error={errors.dueDate?.message} {...register('dueDate')} />
          <div className="grid grid-cols-2 gap-3">
            <SelectWithCreate label="Kategori" options={categoryOptions} onClickCreate={() => setQcCategory(true)} createTooltip="Buat kategori baru" {...register('categoryId')} />
            <SelectWithCreate label="Akun Pembayaran" options={accountOptions} onClickCreate={() => setQcAccount(true)} createTooltip="Buat akun baru" {...register('accountId')} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowModal(false); reset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Pay Modal */}
      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Bayar: ${selectedBill?.name}`} size="sm">
        <div className="space-y-4">
          <Input label="Nominal Dibayar" type="number" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setPayModal(null)}>Batal</Button>
            <Button
              variant="success"
              className="flex-1"
              loading={payMutation.isPending}
              onClick={() => payMutation.mutate({ id: payModal!, data: { paidAt: new Date().toISOString(), amountPaid } })}
            >
              <CheckCircle size={16} /> Konfirmasi Bayar
            </Button>
          </div>
        </div>
      </Modal>

      {/* Quick Create Modals */}
      <QuickCreateAccount open={qcAccount} onClose={() => setQcAccount(false)} />
      <QuickCreateCategory open={qcCategory} onClose={() => setQcCategory(false)} />
    </div>
  )
}
