'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Wallet, CreditCard, Smartphone, TrendingUp, Archive } from 'lucide-react'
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
import { formatCurrency } from '@/lib/utils'
import type { AccountType } from '@/types'

const accountTypeIcons: Record<AccountType, React.ReactNode> = {
  CASH: <Wallet size={20} />,
  BANK: <CreditCard size={20} />,
  EWALLET: <Smartphone size={20} />,
  INVESTMENT: <TrendingUp size={20} />,
}
const accountTypeGradients: Record<AccountType, string> = {
  CASH: 'var(--success-gradient)',
  BANK: 'var(--primary-gradient)',
  EWALLET: 'var(--secondary-gradient)',
  INVESTMENT: 'var(--info-gradient)',
}

const schema = z.object({
  name: z.string().min(1, 'Nama akun wajib diisi'),
  type: z.enum(['CASH', 'BANK', 'EWALLET', 'INVESTMENT']),
  currency: z.string().min(1),
  startingBalance: z.string().min(1),
})
type FormData = z.infer<typeof schema>

export default function AccountsPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)

  const { data: accounts, isLoading } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsService.list({ archived: false }),
  })

  const createMutation = useMutation({
    mutationFn: accountsService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); toast.success('Akun berhasil dibuat!'); setShowModal(false); reset() },
    onError: () => toast.error('Gagal membuat akun'),
  })

  const archiveMutation = useMutation({
    mutationFn: ({ id, isArchived }: { id: string; isArchived: boolean }) => accountsService.archive(id, isArchived),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); toast.success('Akun diarsipkan') },
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'BANK', currency: 'IDR', startingBalance: '0' },
  })

  const totalBalance = accounts?.reduce((sum, a) => sum + parseFloat(a.currentBalance || '0'), 0) || 0

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Akun" subtitle={`${accounts?.length || 0} akun aktif`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {/* Total Balance Card */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div
            className="rounded-2xl p-6 text-white"
            style={{ background: 'var(--primary-gradient)', boxShadow: 'var(--shadow-raised)' }}
          >
            <p className="text-sm opacity-80 mb-2">Total Saldo Semua Akun</p>
            <p className="text-3xl font-bold font-mono-finance">{formatCurrency(totalBalance)}</p>
          </div>
        </motion.div>

        {/* Accounts Grid */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Daftar Akun</h2>
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tambah Akun
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            [...Array(3)].map((_, i) => <SkeletonCard key={i} />)
          ) : accounts?.map((account, idx) => (
            <motion.div
              key={account.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.07 }}
            >
              <Card hoverable>
                <div className="flex items-start gap-4">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{
                      background: accountTypeGradients[account.type as AccountType],
                      boxShadow: 'var(--shadow-flat)',
                    }}
                  >
                    {accountTypeIcons[account.type as AccountType]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{account.name}</p>
                      <button
                        onClick={() => archiveMutation.mutate({ id: account.id, isArchived: true })}
                        className="p-1 rounded-lg hover:bg-white/50 ml-1"
                        style={{ color: 'var(--text-muted)' }}
                        title="Arsipkan"
                      >
                        <Archive size={13} />
                      </button>
                    </div>
                    <Badge variant={
                      account.type === 'BANK' ? 'info'
                      : account.type === 'EWALLET' ? 'income'
                      : account.type === 'INVESTMENT' ? 'transfer'
                      : 'default'
                    }>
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
        </div>
      </div>

      <Modal open={showModal} onClose={() => { setShowModal(false); reset() }} title="Tambah Akun Baru">
        <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
          <Input label="Nama Akun" placeholder="BCA, GoPay, dll" error={errors.name?.message} {...register('name')} />
          <Select
            label="Tipe Akun"
            options={[
              { value: 'BANK', label: 'Bank' },
              { value: 'CASH', label: 'Tunai' },
              { value: 'EWALLET', label: 'E-Wallet' },
              { value: 'INVESTMENT', label: 'Investasi' },
            ]}
            {...register('type')}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Mata Uang"
              options={[{ value: 'IDR', label: 'IDR (Rupiah)' }, { value: 'USD', label: 'USD (Dollar)' }]}
              {...register('currency')}
            />
            <Input label="Saldo Awal" type="number" placeholder="0" {...register('startingBalance')} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowModal(false); reset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
