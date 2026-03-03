'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Trash2, DollarSign } from 'lucide-react'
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
import { investmentsService } from '@/services/investments.service'
import type { AssetType } from '@/types'

const schema = z.object({
  name: z.string().min(1),
  symbol: z.string().min(1),
  assetType: z.enum(['STOCK', 'CRYPTO', 'GOLD', 'FUND', 'OTHER']),
  currency: z.string().min(1),
})
type FormData = z.infer<typeof schema>

const assetTypeColors: Record<AssetType, string> = {
  STOCK: 'var(--primary-gradient)', CRYPTO: 'var(--warning-gradient)',
  GOLD: 'linear-gradient(135deg, #F59E0B, #B45309)',
  FUND: 'var(--success-gradient)', OTHER: 'var(--secondary-gradient)',
}

export default function AssetsPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)

  const { data: assets, isLoading } = useQuery({
    queryKey: ['invest-assets'],
    queryFn: investmentsService.listAssets,
  })

  const createMutation = useMutation({
    mutationFn: investmentsService.createAsset,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invest-assets'] }); toast.success('Aset ditambahkan!'); setShowModal(false); reset() },
  })
  const deleteMutation = useMutation({
    mutationFn: investmentsService.deleteAsset,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invest-assets'] }); toast.success('Aset dihapus') },
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { assetType: 'STOCK', currency: 'USD' },
  })

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Aset Investasi" subtitle={`${assets?.length || 0} aset terdaftar`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tambah Aset
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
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
                      <button onClick={() => deleteMutation.mutate(asset.id)} className="p-1 rounded hover:bg-red-50" style={{ color: 'var(--text-muted)' }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="info">{asset.assetType}</Badge>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{asset.currency}</span>
                    </div>
                    {asset.currentPrice && (
                      <p className="text-base font-bold font-mono-finance mt-2" style={{ color: 'var(--text-primary)' }}>
                        {asset.currentPrice}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
          {!isLoading && !assets?.length && (
            <div className="col-span-3 text-center py-12" style={{ color: 'var(--text-muted)' }}>
              <DollarSign size={40} strokeWidth={1} className="mx-auto mb-3" />
              <p className="text-sm">Belum ada aset investasi</p>
            </div>
          )}
        </div>
      </div>

      <Modal open={showModal} onClose={() => { setShowModal(false); reset() }} title="Tambah Aset Investasi">
        <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
          <Input label="Nama Aset" placeholder="Apple Inc., Bitcoin, dll" error={errors.name?.message} {...register('name')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Symbol/Ticker" placeholder="AAPL, BTC" error={errors.symbol?.message} {...register('symbol')} />
            <Select label="Tipe Aset" options={[{ value: 'STOCK', label: 'Saham' }, { value: 'CRYPTO', label: 'Kripto' }, { value: 'GOLD', label: 'Emas' }, { value: 'FUND', label: 'Reksa Dana' }, { value: 'OTHER', label: 'Lainnya' }]} {...register('assetType')} />
          </div>
          <Select label="Mata Uang" options={[{ value: 'USD', label: 'USD' }, { value: 'IDR', label: 'IDR' }]} {...register('currency')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => { setShowModal(false); reset() }}>Batal</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={createMutation.isPending}>Simpan</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
