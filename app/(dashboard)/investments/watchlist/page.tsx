'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Trash2, Bell, BellOff } from 'lucide-react'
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
import { SelectWithCreate } from '@/components/ui/SelectWithCreate'
import { QuickCreateAsset } from '@/components/ui/QuickCreateAsset'

export default function WatchlistPage() {
  const qc = useQueryClient()
  const [showWatchModal, setShowWatchModal] = useState(false)
  const [showAlertModal, setShowAlertModal] = useState(false)
  const [selectedAssetId, setSelectedAssetId] = useState('')
  const [alertForm, setAlertForm] = useState({ assetId: '', condition: 'ABOVE', targetPrice: '' })
  const [qcAsset, setQcAsset] = useState(false)

  const { data: watchlist, isLoading } = useQuery({ queryKey: ['watchlist'], queryFn: investmentsService.listWatchlist })
  const { data: alerts } = useQuery({ queryKey: ['alerts'], queryFn: () => investmentsService.listAlerts() })
  const { data: assets } = useQuery({ queryKey: ['invest-assets'], queryFn: investmentsService.listAssets })

  const addMutation = useMutation({
    mutationFn: investmentsService.addWatchlist,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['watchlist'] }); toast.success('Ditambahkan ke watchlist!'); setShowWatchModal(false) },
  })
  const removeMutation = useMutation({
    mutationFn: investmentsService.removeWatchlist,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['watchlist'] }); toast.success('Dihapus dari watchlist') },
  })
  const createAlertMutation = useMutation({
    mutationFn: investmentsService.createAlert,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['alerts'] }); toast.success('Alert dibuat!'); setShowAlertModal(false) },
  })
  const deleteAlertMutation = useMutation({
    mutationFn: investmentsService.deleteAlert,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['alerts'] }); toast.success('Alert dihapus') },
  })
  const toggleAlertMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => investmentsService.updateAlert(id, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  })

  const assetOptions = [{ value: '', label: '— Pilih Aset —' }, ...(assets?.map(a => ({ value: a.id, label: `${a.symbol} - ${a.name}` })) || [])]

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Watchlist & Alerts" subtitle="Pantau harga aset favorit" />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {/* Watchlist Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Watchlist ({watchlist?.length || 0})</h2>
            <Button variant="primary" size="sm" onClick={() => setShowWatchModal(true)}>
              <Plus size={14} /> Tambah
            </Button>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
          ) : watchlist?.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {watchlist.map((item, idx) => (
                <motion.div key={item.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.05 }}>
                  <Card hoverable>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                          style={{ background: 'var(--info-gradient)', boxShadow: 'var(--shadow-flat)' }}>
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
                          className="p-1.5 rounded-lg" style={{ background: 'var(--warning-soft)', color: 'var(--warning-text)' }}
                        ><Bell size={13} /></button>
                        <button onClick={() => removeMutation.mutate(item.id)} className="p-1.5 rounded-lg hover:bg-red-50" style={{ color: 'var(--text-muted)' }}>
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

        {/* Alerts Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Price Alerts ({alerts?.length || 0})</h2>
            <Button variant="secondary" size="sm" onClick={() => setShowAlertModal(true)}>
              <Bell size={14} /> Tambah Alert
            </Button>
          </div>
          <div className="space-y-3">
            {alerts?.map((alert, idx) => (
              <motion.div key={alert.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}>
                <Card>
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: alert.isActive ? 'var(--warning-soft)' : 'var(--bg-sunken)', color: alert.isActive ? 'var(--warning-text)' : 'var(--text-muted)' }}>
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
                      <button onClick={() => toggleAlertMutation.mutate({ id: alert.id, isActive: !alert.isActive })}
                        className="p-1.5 rounded-lg" style={{ background: 'var(--info-soft)', color: 'var(--info-text)' }}>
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

      <Modal open={showWatchModal} onClose={() => setShowWatchModal(false)} title="Tambah ke Watchlist" size="sm">
        <div className="space-y-4">
          <SelectWithCreate label="Pilih Aset" options={assetOptions} value={selectedAssetId} onChange={e => setSelectedAssetId(e.target.value)} onClickCreate={() => setQcAsset(true)} createTooltip="Tambah aset baru" />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setShowWatchModal(false)}>Batal</Button>
            <Button variant="primary" className="flex-1" loading={addMutation.isPending}
              onClick={() => selectedAssetId && addMutation.mutate(selectedAssetId)}>Tambah</Button>
          </div>
        </div>
      </Modal>

      <Modal open={showAlertModal} onClose={() => setShowAlertModal(false)} title="Buat Price Alert" size="sm">
        <div className="space-y-4">
          <SelectWithCreate label="Aset" options={assetOptions} value={alertForm.assetId} onChange={e => setAlertForm(p => ({ ...p, assetId: e.target.value }))} onClickCreate={() => setQcAsset(true)} createTooltip="Tambah aset baru" />
          <Select label="Kondisi" options={[{ value: 'ABOVE', label: 'Di atas harga' }, { value: 'BELOW', label: 'Di bawah harga' }]}
            value={alertForm.condition} onChange={e => setAlertForm(p => ({ ...p, condition: e.target.value }))} />
          <Input label="Target Harga" type="number" placeholder="200.00" value={alertForm.targetPrice}
            onChange={e => setAlertForm(p => ({ ...p, targetPrice: e.target.value }))} />
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1" onClick={() => setShowAlertModal(false)}>Batal</Button>
            <Button variant="primary" className="flex-1" loading={createAlertMutation.isPending}
              onClick={() => createAlertMutation.mutate({ assetId: alertForm.assetId, condition: alertForm.condition as 'ABOVE', targetPrice: alertForm.targetPrice })}>
              Simpan
            </Button>
          </div>
        </div>
      </Modal>
      {/* Quick Create Asset */}
      <QuickCreateAsset
        open={qcAsset}
        onClose={() => setQcAsset(false)}
        onCreated={(asset) => {
          setSelectedAssetId(asset.id)
          setAlertForm(p => ({ ...p, assetId: asset.id }))
        }}
      />
    </div>
  )
}
