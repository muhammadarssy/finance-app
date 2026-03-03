'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Modal } from './Modal'
import { Input } from './Input'
import { Button } from './Button'
import { tagsService } from '@/services/tags.service'
import type { Tag } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
  onCreated?: (tag: Tag) => void
}

const COLORS = [
  '#6366F1', '#8B5CF6', '#EC4899', '#EF4444',
  '#F59E0B', '#10B981', '#3B82F6', '#14B8A6',
]

export function QuickCreateTag({ open, onClose, onCreated }: Props) {
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [color, setColor] = useState(COLORS[0])

  const mutation = useMutation({
    mutationFn: () => tagsService.create({ name, color }),
    onSuccess: (tag) => {
      qc.invalidateQueries({ queryKey: ['tags'] })
      toast.success('Tag berhasil dibuat!')
      onCreated?.(tag)
      onClose()
      setName('')
      setColor(COLORS[0])
    },
    onError: () => toast.error('Gagal membuat tag'),
  })

  return (
    <Modal open={open} onClose={onClose} title="Buat Tag Baru" size="sm">
      <div className="space-y-4">
        <Input
          label="Nama Tag"
          placeholder="Belanja, Penting, Darurat..."
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <div>
          <label className="text-sm font-medium block mb-2" style={{ color: 'var(--text-secondary)' }}>
            Warna
          </label>
          <div className="flex gap-2 flex-wrap">
            {COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="w-7 h-7 rounded-full transition-all"
                style={{
                  background: c,
                  boxShadow: color === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : 'none',
                  transform: color === c ? 'scale(1.15)' : 'scale(1)',
                }}
              />
            ))}
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>Batal</Button>
          <Button
            type="button"
            variant="primary"
            className="flex-1"
            loading={mutation.isPending}
            disabled={!name}
            onClick={() => mutation.mutate()}
          >
            Simpan
          </Button>
        </div>
      </div>
    </Modal>
  )
}
