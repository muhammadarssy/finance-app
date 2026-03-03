'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Modal } from './Modal'
import { Input } from './Input'
import { Select } from './Select'
import { Button } from './Button'
import { categoriesService } from '@/services/categories.service'
import type { Category } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
  onCreated?: (category: Category) => void
  defaultType?: 'INCOME' | 'EXPENSE'
}

export function QuickCreateCategory({ open, onClose, onCreated, defaultType = 'EXPENSE' }: Props) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ name: '', type: defaultType })

  const mutation = useMutation({
    mutationFn: () => categoriesService.create(form),
    onSuccess: (category) => {
      qc.invalidateQueries({ queryKey: ['categories'] })
      toast.success('Kategori berhasil dibuat!')
      onCreated?.(category)
      onClose()
      setForm({ name: '', type: defaultType })
    },
    onError: () => toast.error('Gagal membuat kategori'),
  })

  return (
    <Modal open={open} onClose={onClose} title="Buat Kategori Baru" size="sm">
      <div className="space-y-4">
        <Input
          label="Nama Kategori"
          placeholder="Makanan, Transportasi, Gaji..."
          value={form.name}
          onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
        />
        <Select
          label="Tipe"
          options={[
            { value: 'EXPENSE', label: 'Pengeluaran' },
            { value: 'INCOME', label: 'Pemasukan' },
          ]}
          value={form.type}
          onChange={e => setForm(p => ({ ...p, type: e.target.value as 'INCOME' | 'EXPENSE' }))}
        />
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>Batal</Button>
          <Button
            type="button"
            variant="primary"
            className="flex-1"
            loading={mutation.isPending}
            disabled={!form.name}
            onClick={() => mutation.mutate()}
          >
            Simpan
          </Button>
        </div>
      </div>
    </Modal>
  )
}
