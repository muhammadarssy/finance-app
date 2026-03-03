'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Search, Trash2, Edit2, Tag as TagIcon } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge, TransactionBadge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { SkeletonRow } from '@/components/ui/Skeleton'
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateAccount } from '@/components/ui/QuickCreateAccount'
import { QuickCreateCategory } from '@/components/ui/QuickCreateCategory'
import { QuickCreateTag } from '@/components/ui/QuickCreateTag'
import { transactionsService } from '@/services/transactions.service'
import { accountsService } from '@/services/accounts.service'
import { categoriesService } from '@/services/categories.service'
import { tagsService } from '@/services/tags.service'
import { formatCurrency, formatRelative } from '@/lib/utils'
import type { TransactionType } from '@/types'

const txnSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER']),
  description: z.string().min(1, 'Deskripsi wajib diisi'),
  amount: z.string().min(1, 'Nominal wajib diisi'),
  occurredAt: z.string().min(1, 'Tanggal wajib diisi'),
  accountId: z.string().optional(),
  fromAccountId: z.string().optional(),
  toAccountId: z.string().optional(),
  categoryId: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  notes: z.string().optional(),
})
type TxnForm = z.infer<typeof txnSchema>

export default function TransactionsPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])

  // quick-create modal states
  const [qcAccount, setQcAccount] = useState(false)
  const [qcCategory, setQcCategory] = useState(false)
  const [qcTag, setQcTag] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['transactions', typeFilter, search, page],
    queryFn: () => transactionsService.list({
      type: typeFilter as TransactionType || undefined,
      q: search || undefined,
      page, limit: 20, sort: 'occurredAt:desc',
    }),
  })

  const { data: accounts } = useQuery({ queryKey: ['accounts'], queryFn: () => accountsService.list({ archived: false }) })
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: () => categoriesService.list({ includeChildren: true, archived: false }) })
  const { data: tags } = useQuery({ queryKey: ['tags'], queryFn: tagsService.list })

  const createMutation = useMutation({
    mutationFn: transactionsService.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      toast.success('Transaksi berhasil dibuat!')
      setShowModal(false)
      reset()
      setSelectedTagIds([])
    },
    onError: () => toast.error('Gagal membuat transaksi'),
  })

  const deleteMutation = useMutation({
    mutationFn: transactionsService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transactions'] }); toast.success('Transaksi dihapus') },
  })

  const { register, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm<TxnForm>({
    resolver: zodResolver(txnSchema),
    defaultValues: { type: 'EXPENSE', occurredAt: new Date().toISOString().slice(0, 16) },
  })
  const txnType = watch('type')

  const accountOptions = [{ value: '', label: '— Pilih Akun —' }, ...(accounts?.map(a => ({ value: a.id, label: `${a.name} (${a.type})` })) || [])]
  const categoryOptions = [{ value: '', label: '— Pilih Kategori —' }, ...(categories?.map(c => ({ value: c.id, label: c.name })) || [])]

  const onSubmit = (data: TxnForm) => createMutation.mutate({
    ...data,
    occurredAt: new Date(data.occurredAt).toISOString(),
    tagIds: selectedTagIds,
  })

  const toggleTag = (tagId: string) => {
    const next = selectedTagIds.includes(tagId)
      ? selectedTagIds.filter(id => id !== tagId)
      : [...selectedTagIds, tagId]
    setSelectedTagIds(next)
    setValue('tagIds', next)
  }

  const closeModal = () => { setShowModal(false); reset(); setSelectedTagIds([]) }

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Transaksi" subtitle={`${data?.pagination?.total || 0} total transaksi`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-36">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              className="w-full h-10 pl-9 pr-4 text-sm rounded-xl outline-none"
              placeholder="Cari transaksi..."
              style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: 'var(--text-primary)' }}
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
            />
          </div>
          <select
            className="h-10 px-4 text-sm rounded-xl outline-none cursor-pointer"
            style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-sunken)', color: 'var(--text-primary)' }}
            value={typeFilter}
            onChange={e => { setTypeFilter(e.target.value); setPage(1) }}
          >
            <option value="">Semua Tipe</option>
            <option value="INCOME">Pemasukan</option>
            <option value="EXPENSE">Pengeluaran</option>
            <option value="TRANSFER">Transfer</option>
          </select>
          <Button variant="primary" size="md" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Tambah
          </Button>
        </div>

        {/* Table */}
        <Card padding="none">
          <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
            <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3">
              {['Deskripsi', 'Kategori', 'Tanggal', 'Nominal', ''].map((h, i) => (
                <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</span>
              ))}
            </div>

            {isLoading ? (
              <div className="px-5">{[...Array(6)].map((_, i) => <SkeletonRow key={i} />)}</div>
            ) : data?.transactions?.length ? (
              data.transactions.map((txn, idx) => (
                <motion.div
                  key={txn.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex md:grid md:grid-cols-[2fr_1fr_1fr_1fr_auto] items-center gap-3 md:gap-4 px-4 md:px-5 py-3.5 hover:bg-white/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-none">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: txn.type === 'INCOME' ? 'var(--success-gradient)' : txn.type === 'EXPENSE' ? 'var(--danger-gradient)' : 'var(--info-gradient)', boxShadow: 'var(--shadow-flat)' }}
                    >
                      <div className="w-5 h-5 rounded-lg bg-white flex items-center justify-center text-xs leading-none">
                        {txn.category?.icon || (txn.type === 'INCOME' ? '↓' : txn.type === 'EXPENSE' ? '↑' : '⇄')}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{txn.description}</p>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <TransactionBadge type={txn.type} />
                        {txn.tags?.map((tag, i) => (
                          <span
                            key={tag.id ?? i}
                            className="px-1.5 py-0.5 rounded-full font-semibold"
                            style={{ fontSize: '10px', background: tag.color || 'var(--info-soft)', color: tag.color ? '#fff' : 'var(--info-text)' }}
                          >
                            {tag.name}
                          </span>
                        ))}
                        <span className="md:hidden text-xs" style={{ color: 'var(--text-muted)' }}>
                          {txn.category?.name ? `${txn.category.name} · ` : ''}{formatRelative(txn.occurredAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="hidden md:block text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {txn.category?.name || '—'}
                  </span>
                  <span className="hidden md:block text-xs" style={{ color: 'var(--text-muted)' }}>
                    {formatRelative(txn.occurredAt)}
                  </span>
                  <span
                    className="text-sm font-bold font-mono-finance shrink-0 md:shrink"
                    style={{ color: txn.type === 'INCOME' ? 'var(--success-from)' : txn.type === 'EXPENSE' ? 'var(--danger-from)' : 'var(--info-from)' }}
                  >
                    {txn.type === 'INCOME' ? '+' : txn.type === 'EXPENSE' ? '-' : ''}
                    {formatCurrency(txn.amount)}
                  </span>
                  <div className="flex gap-1 shrink-0">
                    <button className="p-1.5 rounded-lg hover:bg-white/60" style={{ color: 'var(--text-muted)' }}>
                      <Edit2 size={13} />
                    </button>
                    <button
                      className="p-1.5 rounded-lg hover:bg-red-50"
                      style={{ color: 'var(--text-muted)' }}
                      onClick={() => deleteMutation.mutate(txn.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </motion.div>
              ))
            ) : (
              <p className="text-sm text-center py-12" style={{ color: 'var(--text-muted)' }}>Belum ada transaksi</p>
            )}
          </div>

          {data && (data.pagination?.totalPages ?? 0) > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Halaman {data.pagination.page} dari {data.pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
                <Button size="sm" variant="secondary" disabled={page >= data.pagination.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Create Modal */}
      <Modal open={showModal} onClose={closeModal} title="Tambah Transaksi" size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Tipe */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Tipe Transaksi</label>
            <select
              className="w-full h-11 pl-4 pr-4 text-sm rounded-xl appearance-none outline-none cursor-pointer"
              style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-sunken)' }}
              {...register('type')}
            >
              <option value="EXPENSE">Pengeluaran</option>
              <option value="INCOME">Pemasukan</option>
              <option value="TRANSFER">Transfer</option>
            </select>
          </div>

          <Input label="Deskripsi" placeholder="Makan siang, Gaji, dll" error={errors.description?.message} {...register('description')} />
          <Input label="Nominal" placeholder="50000" type="number" error={errors.amount?.message} {...register('amount')} />
          <Input label="Tanggal & Waktu" type="datetime-local" error={errors.occurredAt?.message} {...register('occurredAt')} />

          {txnType === 'TRANSFER' ? (
            <div className="grid grid-cols-2 gap-3">
              <SelectWithCreate
                label="Dari Akun"
                options={accountOptions}
                onClickCreate={() => setQcAccount(true)}
                createTooltip="Buat akun baru"
                {...register('fromAccountId')}
              />
              <SelectWithCreate
                label="Ke Akun"
                options={accountOptions}
                onClickCreate={() => setQcAccount(true)}
                createTooltip="Buat akun baru"
                {...register('toAccountId')}
              />
            </div>
          ) : (
            <SelectWithCreate
              label="Akun"
              options={accountOptions}
              onClickCreate={() => setQcAccount(true)}
              createTooltip="Buat akun baru"
              {...register('accountId')}
            />
          )}

          {txnType !== 'TRANSFER' && (
            <SelectWithCreate
              label="Kategori"
              options={categoryOptions}
              onClickCreate={() => setQcCategory(true)}
              createTooltip="Buat kategori baru"
              {...register('categoryId')}
            />
          )}

          {/* Tags picker */}
          {txnType !== 'TRANSFER' && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <TagIcon size={13} />
                  Tags
                </label>
                <button
                  type="button"
                  onClick={() => setQcTag(true)}
                  className="text-xs font-semibold flex items-center gap-1 px-2 py-1 rounded-lg"
                  style={{ background: 'var(--bg-base)', boxShadow: 'var(--shadow-flat)', color: 'var(--primary-from)' }}
                >
                  <Plus size={11} /> Buat Tag
                </button>
              </div>
              {tags && tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {tags.map(tag => {
                    const selected = selectedTagIds.includes(tag.id)
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTag(tag.id)}
                        className="px-3 py-1 rounded-full text-xs font-semibold transition-all"
                        style={{
                          background: selected ? (tag.color || 'var(--primary-from)') : 'var(--bg-base)',
                          color: selected ? '#fff' : 'var(--text-secondary)',
                          boxShadow: 'var(--shadow-flat)',
                        }}
                      >
                        {tag.name}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Belum ada tag — klik "Buat Tag" di atas
                </p>
              )}
            </div>
          )}

          <Input label="Catatan (opsional)" placeholder="Catatan tambahan..." {...register('notes')} />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={closeModal}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Quick Create Modals */}
      <QuickCreateAccount
        open={qcAccount}
        onClose={() => setQcAccount(false)}
        onCreated={(account) => {
          if (txnType === 'TRANSFER') {
            setValue('fromAccountId', account.id)
          } else {
            setValue('accountId', account.id)
          }
        }}
      />
      <QuickCreateCategory
        open={qcCategory}
        onClose={() => setQcCategory(false)}
        onCreated={(category) => setValue('categoryId', category.id)}
        defaultType={txnType === 'INCOME' ? 'INCOME' : 'EXPENSE'}
      />
      <QuickCreateTag
        open={qcTag}
        onClose={() => setQcTag(false)}
        onCreated={(tag) => {
          const next = [...selectedTagIds, tag.id]
          setSelectedTagIds(next)
          setValue('tagIds', next)
        }}
      />
    </div>
  )
}
