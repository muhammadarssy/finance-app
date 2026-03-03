'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Modal } from './Modal'
import { Input } from './Input'
import { Select } from './Select'
import { Button } from './Button'
import { investmentsService } from '@/services/investments.service'
import type { InvestAsset } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
  onCreated?: (asset: InvestAsset) => void
}

const INITIAL = { name: '', symbol: '', assetType: 'STOCK', currency: 'USD' }

export function QuickCreateAsset({ open, onClose, onCreated }: Props) {
  const qc = useQueryClient()
  const [form, setForm] = useState(INITIAL)

  const mutation = useMutation({
    mutationFn: () => investmentsService.createAsset(form),
    onSuccess: (asset) => {
      qc.invalidateQueries({ queryKey: ['invest-assets'] })
      toast.success('Aset berhasil ditambahkan!')
      onCreated?.(asset)
      onClose()
      setForm(INITIAL)
    },
    onError: () => toast.error('Gagal menambahkan aset'),
  })

  return (
    <Modal open={open} onClose={onClose} title="Tambah Aset Baru" size="sm">
      <div className="space-y-4">
        <Input
          label="Nama Aset"
          placeholder="Apple Inc., Bitcoin, Reksa Dana X..."
          value={form.name}
          onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Symbol / Ticker"
            placeholder="AAPL, BTC..."
            value={form.symbol}
            onChange={e => setForm(p => ({ ...p, symbol: e.target.value.toUpperCase() }))}
          />
          <Select
            label="Tipe Aset"
            options={[
              { value: 'STOCK', label: 'Saham' },
              { value: 'CRYPTO', label: 'Kripto' },
              { value: 'GOLD', label: 'Emas' },
              { value: 'FUND', label: 'Reksa Dana' },
              { value: 'OTHER', label: 'Lainnya' },
            ]}
            value={form.assetType}
            onChange={e => setForm(p => ({ ...p, assetType: e.target.value }))}
          />
        </div>
        <Select
          label="Mata Uang"
          options={[{ value: 'USD', label: 'USD' }, { value: 'IDR', label: 'IDR' }]}
          value={form.currency}
          onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}
        />
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>Batal</Button>
          <Button
            type="button"
            variant="primary"
            className="flex-1"
            loading={mutation.isPending}
            disabled={!form.name || !form.symbol}
            onClick={() => mutation.mutate()}
          >
            Simpan
          </Button>
        </div>
      </div>
    </Modal>
  )
}
