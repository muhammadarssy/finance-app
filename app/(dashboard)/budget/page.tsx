'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Trash2, ChevronLeft, ChevronRight, Target } from 'lucide-react'
import toast from 'react-hot-toast'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { budgetsService } from '@/services/budgets.service'
import { categoriesService } from '@/services/categories.service'
import { formatCurrency } from '@/lib/utils'
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateCategory } from '@/components/ui/QuickCreateCategory'

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

export default function BudgetPage() {
  const qc = useQueryClient()
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [showModal, setShowModal] = useState(false)
  const [newItem, setNewItem] = useState({ categoryId: '', limit: '' })
  const [qcCategory, setQcCategory] = useState(false)

  const { data: currentBudget, isLoading } = useQuery({
    queryKey: ['budgets', month, year],
    queryFn: () => budgetsService.getByMonth(month, year),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => categoriesService.list({ type: 'EXPENSE', archived: false }),
  })
  const [items, setItems] = useState<{ categoryId: string; limit: string }[]>([])

  const upsertMutation = useMutation({
    mutationFn: budgetsService.upsert,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Anggaran disimpan!')
      setShowModal(false)
    },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => budgetsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] })
      toast.success('Anggaran dihapus!')
    },
  })

  const handleAddItem = () => {
    if (!newItem.categoryId || !newItem.limit) return
    setItems(prev => [...prev.filter(i => i.categoryId !== newItem.categoryId), newItem])
    setNewItem({ categoryId: '', limit: '' })
  }

  const handleSave = () => {
    if (!items.length) return toast.error('Tambah minimal 1 kategori')
    upsertMutation.mutate({ month, year, items })
  }

  const categoryOptions = [
    { value: '', label: '— Pilih Kategori —' },
    ...(categories?.map(c => ({ value: c.id, label: c.name })) || []),
  ]

  const totalBudget = currentBudget?.items.reduce((sum, i) => sum + i.limitAmount, 0) || 0
  const totalSpent = currentBudget?.totalSpent ?? 0
  const totalRemaining = currentBudget?.totalRemaining ?? 0
  const totalPercent = currentBudget?.totalPercent ?? 0

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Anggaran" subtitle={`${MONTHS[month - 1]} ${year}`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
        {/* Month Navigator */}
        <div className="flex items-center justify-between">
          <Button variant="secondary" size="sm" onClick={() => {
            if (month === 1) { setMonth(12); setYear(y => y - 1) } else setMonth(m => m - 1)
          }}>
            <ChevronLeft size={16} />
          </Button>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            {MONTHS[month - 1]} {year}
          </h2>
          <Button variant="secondary" size="sm" onClick={() => {
            if (month === 12) { setMonth(1); setYear(y => y + 1) } else setMonth(m => m + 1)
          }}>
            <ChevronRight size={16} />
          </Button>
        </div>

        {/* Summary */}
        {currentBudget && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div
              className="rounded-2xl p-5 text-white"
              style={{ background: 'var(--primary-gradient)', boxShadow: 'var(--shadow-raised)' }}
            >
              <div className="flex justify-between mb-4">
                <div>
                  <p className="text-xs opacity-70 mb-1">Total Anggaran</p>
                  <p className="text-2xl font-bold font-mono-finance">{formatCurrency(totalBudget)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs opacity-70 mb-1">Terpakai</p>
                  <p className="text-2xl font-bold font-mono-finance">{formatCurrency(totalSpent)}</p>
                </div>
              </div>
              <div className="w-full rounded-full overflow-hidden h-2" style={{ background: 'rgba(255,255,255,0.2)' }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${totalPercent}%`,
                    background: 'rgba(255,255,255,0.9)',
                    transition: 'width 600ms ease-out',
                  }}
                />
              </div>
              <p className="text-xs opacity-70 mt-2 text-right">
                Sisa: {formatCurrency(totalRemaining)}
              </p>
            </div>
          </motion.div>
        )}

        {/* Add Button */}
        <div className="flex justify-end gap-2">
          {currentBudget?.id && (
            <Button
              variant="danger"
              size="sm"
              loading={deleteMutation.isPending}
              onClick={() => {
                if (!confirm(`Hapus anggaran ${MONTHS[month - 1]} ${year}?`)) return
                deleteMutation.mutate(currentBudget.id!)
              }}
            >
              <Trash2 size={14} /> Hapus
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={() => { setItems(currentBudget?.items.map(i => ({ categoryId: i.categoryId, limit: String(i.limitAmount ?? '') })) || []); setShowModal(true) }}>
            <Plus size={14} /> {currentBudget?.id ? 'Edit Anggaran' : 'Buat Anggaran'}
          </Button>
        </div>

        {/* Budget Items */}
        {isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : currentBudget?.items.length ? (
          <div className="space-y-3">
            {currentBudget.items.map((item, idx) => (
              <motion.div
                key={item.categoryId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.06 }}
              >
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
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {item.category?.name || 'Kategori'}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {formatCurrency(item.spent)} dari {formatCurrency(item.limitAmount)}
                        </p>
                      </div>
                    </div>
                    <span
                      className="text-sm font-bold font-mono-finance"
                      style={{ color: item.percentUsed >= 100 ? 'var(--danger-from)' : item.percentUsed >= 70 ? 'var(--warning-from)' : 'var(--success-from)' }}
                    >
                      {formatCurrency(item.remaining)} sisa
                    </span>
                  </div>
                  <ProgressBar value={item.spent} max={item.limitAmount} showPercent={true} />
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16" style={{ color: 'var(--text-muted)' }}>
            <Target size={40} strokeWidth={1} className="mb-3" />
            <p className="text-sm font-medium">Belum ada anggaran bulan ini</p>
            <p className="text-xs mt-1">Buat anggaran untuk memantau pengeluaran</p>
          </div>
        )}
      </div>

      {/* Budget Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Atur Anggaran" size="md">
        <div className="space-y-4">
          <SelectWithCreate
            label="Kategori"
            options={categoryOptions}
            value={newItem.categoryId}
            onChange={e => setNewItem(p => ({ ...p, categoryId: e.target.value }))}
            onClickCreate={() => setQcCategory(true)}
            createTooltip="Buat kategori baru"
          />
          <div className="flex gap-2">
            <div className="flex-1">
              <Input label="Batas (Rp)" type="number" placeholder="1000000" value={newItem.limit}
                onChange={e => setNewItem(p => ({ ...p, limit: e.target.value }))} />
            </div>
            <div className="flex items-end pb-0.5">
              <Button variant="secondary" size="md" onClick={handleAddItem}><Plus size={16} /> Tambah</Button>
            </div>
          </div>

          {/* Items preview */}
          {items.length > 0 && (
            <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--bg-base)', boxShadow: 'var(--shadow-sunken)' }}>
              {items.map(item => (
                <div key={item.categoryId} className="flex items-center justify-between text-sm gap-2">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {categories?.find(c => c.id === item.categoryId)?.name || item.categoryId}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold font-mono-finance" style={{ color: 'var(--text-primary)' }}>
                      {formatCurrency(item.limit)}
                    </span>
                    <button
                      onClick={() => setItems(prev => prev.filter(i => i.categoryId !== item.categoryId))}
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
            <Button type="button" variant="ghost" className="flex-1" onClick={() => setShowModal(false)}>Batal</Button>
            <Button type="button" variant="primary" className="flex-1" loading={upsertMutation.isPending} onClick={handleSave}>Simpan</Button>
          </div>
        </div>
      </Modal>

      {/* Quick Create Category */}
      <QuickCreateCategory
        open={qcCategory}
        onClose={() => setQcCategory(false)}
        defaultType="EXPENSE"
        onCreated={(category) => setNewItem(p => ({ ...p, categoryId: category.id }))}
      />
    </div>
  )
}
