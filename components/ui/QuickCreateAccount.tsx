'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Modal } from './Modal'
import { Input } from './Input'
import { Select } from './Select'
import { Button } from './Button'
import { accountsService } from '@/services/accounts.service'
import type { Account } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
  onCreated?: (account: Account) => void
}

const INITIAL = { name: '', type: 'BANK', currency: 'IDR', startingBalance: '0' }

export function QuickCreateAccount({ open, onClose, onCreated }: Props) {
  const qc = useQueryClient()
  const [form, setForm] = useState(INITIAL)

  const mutation = useMutation({
    mutationFn: () => accountsService.create(form),
    onSuccess: (account) => {
      qc.invalidateQueries({ queryKey: ['accounts'] })
      toast.success('Akun berhasil dibuat!')
      onCreated?.(account)
      onClose()
      setForm(INITIAL)
    },
    onError: () => toast.error('Gagal membuat akun'),
  })

  return (
    <Modal open={open} onClose={onClose} title="Buat Akun Baru" size="sm">
      <div className="space-y-4">
        <Input
          label="Nama Akun"
          placeholder="BCA, GoPay, Dompet..."
          value={form.name}
          onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
        />
        <Select
          label="Tipe Akun"
          options={[
            { value: 'BANK', label: 'Bank' },
            { value: 'CASH', label: 'Tunai' },
            { value: 'EWALLET', label: 'E-Wallet' },
            { value: 'INVESTMENT', label: 'Investasi' },
          ]}
          value={form.type}
          onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Mata Uang"
            options={[{ value: 'IDR', label: 'IDR' }, { value: 'USD', label: 'USD' }]}
            value={form.currency}
            onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}
          />
          <Input
            label="Saldo Awal"
            type="number"
            placeholder="0"
            value={form.startingBalance}
            onChange={e => setForm(p => ({ ...p, startingBalance: e.target.value }))}
          />
        </div>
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
