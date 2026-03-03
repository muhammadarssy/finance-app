'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Target, Trash2, PiggyBank, CheckCircle2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { goalsService } from '@/services/goals.service'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Goal } from '@/types'

const createSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  targetAmount: z.string().min(1, 'Target wajib diisi'),
  savedAmount: z.string().optional(),
  deadline: z.string().optional(),
})
type CreateForm = z.infer<typeof createSchema>

const GOAL_EMOJIS = ['🏠', '🚗', '✈️', '💍', '📱', '🎓', '💰', '🏋️', '🎮', '🌴']
const GOAL_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']

function GoalCard({ goal, onAddMoney, onDelete }: { goal: Goal; onAddMoney: (g: Goal) => void; onDelete: (id: string) => void }) {
  const saved = parseFloat(goal.savedAmount)
  const target = parseFloat(goal.targetAmount)
  const progress = Math.min(100, goal.progressPercent)
  const accentColor = goal.color || 'var(--primary-from)'

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card style={{ borderLeft: `3px solid ${accentColor}` }}>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            {goal.icon ? (
              <span className="text-2xl leading-none">{goal.icon}</span>
            ) : (
              <Target size={20} style={{ color: accentColor }} />
            )}
            <div>
              <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{goal.name}</p>
              {goal.deadline && (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Target: {formatDate(goal.deadline)}</p>
              )}
            </div>
          </div>
          {goal.isCompleted ? (
            <CheckCircle2 size={20} style={{ color: 'var(--success-from)', flexShrink: 0 }} />
          ) : (
            <div className="flex gap-1">
              <Button variant="secondary" size="sm" onClick={() => onAddMoney(goal)}>
                <PiggyBank size={13} /> Tabung
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onDelete(goal.id)}>
                <Trash2 size={13} />
              </Button>
            </div>
          )}
        </div>

        <div className="mb-2">
          <ProgressBar value={progress} max={100} showPercent={false} height={8} />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span style={{ color: 'var(--text-muted)' }}>
            <span className="font-mono-finance font-semibold" style={{ color: 'var(--text-primary)' }}>
              {formatCurrency(saved)}
            </span>
            {' '}/ {formatCurrency(target)}
          </span>
          <span
            className="font-semibold"
            style={{ color: goal.isCompleted ? 'var(--success-from)' : accentColor }}
          >
            {progress.toFixed(0)}%
          </span>
        </div>

        {!goal.isCompleted && (
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Sisa: {formatCurrency(parseFloat(goal.remaining))}
          </p>
        )}
      </Card>
    </motion.div>
  )
}

export default function GoalsPage() {
  const qc = useQueryClient()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [addMoneyModal, setAddMoneyModal] = useState<Goal | null>(null)
  const [addAmount, setAddAmount] = useState('')
  const [selectedEmoji, setSelectedEmoji] = useState(GOAL_EMOJIS[0])
  const [selectedColor, setSelectedColor] = useState(GOAL_COLORS[0])

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: goalsService.list,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
  })

  const createMutation = useMutation({
    mutationFn: (data: CreateForm) =>
      goalsService.create({
        name: data.name,
        targetAmount: parseFloat(data.targetAmount),
        savedAmount: data.savedAmount ? parseFloat(data.savedAmount) : 0,
        icon: selectedEmoji,
        color: selectedColor,
        deadline: data.deadline || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] })
      toast.success('Goal ditambahkan!')
      setShowCreateModal(false)
      reset()
    },
    onError: () => toast.error('Gagal menambahkan goal'),
  })

  const addMutation = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) => goalsService.addAmount(id, amount),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] })
      toast.success('Dana berhasil ditambahkan!')
      setAddMoneyModal(null)
      setAddAmount('')
    },
    onError: () => toast.error('Gagal menambahkan dana'),
  })

  const deleteMutation = useMutation({
    mutationFn: goalsService.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goals'] }); toast.success('Goal dihapus!') },
    onError: () => toast.error('Gagal menghapus'),
  })

  const active = goals.filter(g => !g.isCompleted)
  const completed = goals.filter(g => g.isCompleted)
  const totalSaved = goals.reduce((s, g) => s + parseFloat(g.savedAmount), 0)
  const totalTarget = goals.reduce((s, g) => s + parseFloat(g.targetAmount), 0)

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Target Tabungan" subtitle={`${goals.length} goal aktif`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
        {/* Summary */}
        {goals.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="grid grid-cols-2 gap-3">
            <Card>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Terkumpul</p>
              <p className="text-xl font-bold font-mono-finance mt-1" style={{ color: 'var(--success-from)' }}>
                {formatCurrency(totalSaved)}
              </p>
            </Card>
            <Card>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Target</p>
              <p className="text-xl font-bold font-mono-finance mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatCurrency(totalTarget)}
              </p>
            </Card>
          </motion.div>
        )}

        {/* Add button */}
        <Button onClick={() => setShowCreateModal(true)} size="sm" className="w-full">
          <Plus size={16} /> Tambah Goal
        </Button>

        {/* Active goals */}
        {isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : active.length === 0 && completed.length === 0 ? (
          <Card>
            <div className="flex flex-col items-center py-8 gap-2" style={{ color: 'var(--text-muted)' }}>
              <Target size={36} />
              <p className="text-sm font-medium">Belum ada goal</p>
              <p className="text-xs">Mulai dengan tambah target tabunganmu!</p>
            </div>
          </Card>
        ) : (
          <>
            {active.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Sedang Berjalan ({active.length})
                </p>
                {active.map(g => (
                  <GoalCard
                    key={g.id}
                    goal={g}
                    onAddMoney={setAddMoneyModal}
                    onDelete={(id) => deleteMutation.mutate(id)}
                  />
                ))}
              </div>
            )}
            {completed.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Selesai ({completed.length})
                </p>
                {completed.map(g => (
                  <GoalCard
                    key={g.id}
                    goal={g}
                    onAddMoney={setAddMoneyModal}
                    onDelete={(id) => deleteMutation.mutate(id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => { setShowCreateModal(false); reset() }} title="Tambah Goal">
        <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
          <div>
            <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Pilih Ikon</p>
            <div className="flex flex-wrap gap-2">
              {GOAL_EMOJIS.map(e => (
                <button key={e} type="button"
                  onClick={() => setSelectedEmoji(e)}
                  className="w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all"
                  style={{
                    background: selectedEmoji === e ? 'var(--bg-base)' : 'transparent',
                    boxShadow: selectedEmoji === e ? 'var(--shadow-pressed)' : 'none',
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Pilih Warna</p>
            <div className="flex gap-2">
              {GOAL_COLORS.map(c => (
                <button key={c} type="button"
                  onClick={() => setSelectedColor(c)}
                  className="w-7 h-7 rounded-full transition-all"
                  style={{
                    background: c,
                    outline: selectedColor === c ? `2px solid ${c}` : 'none',
                    outlineOffset: 2,
                  }}
                />
              ))}
            </div>
          </div>

          <Input label="Nama Goal" placeholder="Beli rumah, liburan..." {...register('name')} error={errors.name?.message} />
          <Input label="Target Amount (IDR)" type="number" placeholder="50000000" {...register('targetAmount')} error={errors.targetAmount?.message} />
          <Input label="Dana Awal (opsional)" type="number" placeholder="0" {...register('savedAmount')} />
          <Input label="Deadline (opsional)" type="date" {...register('deadline')} />

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => { setShowCreateModal(false); reset() }}>
              Batal
            </Button>
            <Button type="submit" className="flex-1" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Money Modal */}
      <Modal
        isOpen={!!addMoneyModal}
        onClose={() => { setAddMoneyModal(null); setAddAmount('') }}
        title={`Tabung ke "${addMoneyModal?.name}"`}
      >
        {addMoneyModal && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl" style={{ background: 'var(--bg-base)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Progress sekarang</p>
              <ProgressBar value={addMoneyModal.progressPercent} max={100} showPercent height={8} />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                {formatCurrency(parseFloat(addMoneyModal.savedAmount))} / {formatCurrency(parseFloat(addMoneyModal.targetAmount))}
              </p>
            </div>
            <Input
              label="Jumlah Dana (IDR)"
              type="number"
              placeholder="500000"
              value={addAmount}
              onChange={e => setAddAmount(e.target.value)}
            />
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => { setAddMoneyModal(null); setAddAmount('') }}>
                Batal
              </Button>
              <Button
                className="flex-1"
                disabled={!addAmount || addMutation.isPending}
                onClick={() => addMutation.mutate({ id: addMoneyModal.id, amount: parseFloat(addAmount) })}
              >
                {addMutation.isPending ? 'Menyimpan...' : 'Tabung'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
