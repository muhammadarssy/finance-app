'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, RefreshCw, Play, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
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
import { SkeletonCard } from '@/components/ui/Skeleton'
import { accountsService } from '@/services/accounts.service'
import { categoriesService } from '@/services/categories.service'
import { formatCurrency } from '@/lib/utils'
import api from '@/lib/axios'
import type { RecurringRule } from '@/types'
import type { ApiResponse } from '@/types'
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateAccount } from '@/components/ui/QuickCreateAccount'
import { QuickCreateCategory } from '@/components/ui/QuickCreateCategory'

const schema = z.object({
  name: z.string().min(1),
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.string().min(1),
  schedule: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']),
  scheduleValue: z.string().min(1),
  accountId: z.string().min(1),
  categoryId: z.string().optional(),
})
type FormData = z.infer<typeof schema>

const scheduleLabel: Record<string, string> = { DAILY: 'Harian', WEEKLY: 'Mingguan', MONTHLY: 'Bulanan', YEARLY: 'Tahunan' }

export default function RecurringPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [qcAccount, setQcAccount] = useState(false)
  const [qcCategory, setQcCategory] = useState(false)

  const { data: rules, isLoading } = useQuery({
    queryKey: ['recurring'],
    queryFn: () => api.get<ApiResponse<RecurringRule[]>>('/recurring').then(r => r.data.data),
  })
  const { data: accounts } = useQuery({ queryKey: ['accounts'], queryFn: () => accountsService.list({ archived: false }) })
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: () => categoriesService.list({ archived: false }) })

  const createMutation = useMutation({
    mutationFn: (data: Partial<RecurringRule>) => api.post<ApiResponse<RecurringRule>>('/recurring', data).then(r => r.data.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recurring'] }); toast.success('Aturan dibuat!'); setShowModal(false); reset() },
  })
  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch<ApiResponse<RecurringRule>>(`/recurring/${id}/toggle`, { isActive }).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recurring'] }),
  })
  const runMutation = useMutation({
    mutationFn: (id: string) => api.post(`/recurring/${id}/run`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recurring'] }); toast.success('Transaksi berhasil dibuat!') },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/recurring/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recurring'] }); toast.success('Aturan dihapus') },
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'EXPENSE', schedule: 'MONTHLY', scheduleValue: '1' },
  })
  const accountOptions = [{ value: '', label: '— Pilih Akun —' }, ...(accounts?.map(a => ({ value: a.id, label: a.name })) || [])]
  const categoryOptions = [{ value: '', label: '— Pilih Kategori —' }, ...(categories?.map(c => ({ value: c.id, label: c.name })) || [])]

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Transaksi Berulang" subtitle={`${rules?.length || 0} aturan aktif`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tambah Aturan
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rules?.map((rule, idx) => (
              <motion.div
                key={rule.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.07 }}
              >
                <Card>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                        style={{ background: rule.type === 'INCOME' ? 'var(--success-gradient)' : 'var(--danger-gradient)', boxShadow: 'var(--shadow-flat)' }}
                      >
                        <RefreshCw size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{rule.name}</p>
                        <Badge variant={rule.type === 'INCOME' ? 'income' : 'expense'}>{rule.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}</Badge>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleMutation.mutate({ id: rule.id, isActive: !rule.isActive })}
                      style={{ color: rule.isActive ? 'var(--success-from)' : 'var(--text-muted)' }}
                    >
                      {rule.isActive ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                    </button>
                  </div>
                  <p className="text-xl font-bold font-mono-finance mb-2" style={{ color: 'var(--text-primary)' }}>
                    {formatCurrency(rule.amount)}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="text-xs space-y-0.5" style={{ color: 'var(--text-muted)' }}>
                      <p>Jadwal: <span style={{ color: 'var(--text-secondary)' }}>{scheduleLabel[rule.schedule]}</span></p>
                      {rule.nextRunAt && <p>Berikutnya: <span style={{ color: 'var(--text-secondary)' }}>{new Date(rule.nextRunAt).toLocaleDateString('id-ID')}</span></p>}
                    </div>
                    <div className="flex gap-1">
                      <button
                        className="p-1.5 rounded-lg text-xs"
                        style={{ background: 'var(--info-soft)', color: 'var(--info-text)' }}
                        onClick={() => runMutation.mutate(rule.id)}
                        title="Jalankan sekarang"
                      >
                        <Play size={13} />
                      </button>
                      <button
                        className="p-1.5 rounded-lg hover:bg-red-50"
                        style={{ color: 'var(--text-muted)' }}
                        onClick={() => deleteMutation.mutate(rule.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
            {!rules?.length && (
              <div className="col-span-2 text-center py-12" style={{ color: 'var(--text-muted)' }}>
                <RefreshCw size={40} strokeWidth={1} className="mx-auto mb-3" />
                <p className="text-sm font-medium">Belum ada aturan transaksi berulang</p>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => { setShowModal(false); reset() }} title="Tambah Aturan Berulang">
        <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
          <Input label="Nama" placeholder="Gaji Bulanan, Cicilan, dll" error={errors.name?.message} {...register('name')} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Tipe" options={[{ value: 'EXPENSE', label: 'Pengeluaran' }, { value: 'INCOME', label: 'Pemasukan' }]} {...register('type')} />
            <Input label="Nominal" type="number" placeholder="1000000" error={errors.amount?.message} {...register('amount')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Jadwal" options={[{ value: 'DAILY', label: 'Harian' }, { value: 'WEEKLY', label: 'Mingguan' }, { value: 'MONTHLY', label: 'Bulanan' }, { value: 'YEARLY', label: 'Tahunan' }]} {...register('schedule')} />
            <Input label="Nilai Jadwal" placeholder="1 (tanggal/hari ke-)" {...register('scheduleValue')} />
          </div>
          <SelectWithCreate label="Akun" options={accountOptions} onClickCreate={() => setQcAccount(true)} createTooltip="Buat akun baru" error={errors.accountId?.message} {...register('accountId')} />
          <SelectWithCreate label="Kategori" options={categoryOptions} onClickCreate={() => setQcCategory(true)} createTooltip="Buat kategori baru" {...register('categoryId')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowModal(false); reset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Quick Create Modals */}
      <QuickCreateAccount open={qcAccount} onClose={() => setQcAccount(false)} />
      <QuickCreateCategory open={qcCategory} onClose={() => setQcCategory(false)} />
    </div>
  )
}
