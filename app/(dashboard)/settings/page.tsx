'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { User, Globe, Lock, LogOut } from 'lucide-react'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/stores/auth.store'
import api from '@/lib/axios'

const profileSchema = z.object({
  name: z.string().min(2),
  defaultCurrency: z.string(),
  timezone: z.string(),
})
type ProfileForm = z.infer<typeof profileSchema>

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuthStore()

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      defaultCurrency: user?.defaultCurrency || 'IDR',
      timezone: user?.timezone || 'Asia/Jakarta',
    },
  })

  const onSubmit = async (data: ProfileForm) => {
    try {
      const res = await api.put('/users/me', data)
      updateUser(res.data.data)
      toast.success('Profil diperbarui!')
    } catch {
      toast.error('Gagal memperbarui profil')
    }
  }

  const sections = [
    { icon: User, label: 'Profil & Akun', gradient: 'var(--primary-gradient)' },
    { icon: Globe, label: 'Preferensi', gradient: 'var(--secondary-gradient)' },
    { icon: Lock, label: 'Keamanan', gradient: 'var(--warning-gradient)' },
  ]

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Pengaturan" subtitle="Kelola akun dan preferensi Anda" />

      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="max-w-xl mx-auto space-y-5">
          {/* Profile Card */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <div className="flex items-center gap-4 mb-6">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-bold"
                  style={{ background: 'var(--primary-gradient)', boxShadow: 'var(--shadow-raised)' }}
                >
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
                </div>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input label="Nama Lengkap" error={errors.name?.message} leftIcon={<User size={16} />} {...register('name')} />
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="Mata Uang Default"
                    options={[{ value: 'IDR', label: 'IDR — Rupiah' }, { value: 'USD', label: 'USD — Dollar' }, { value: 'EUR', label: 'EUR — Euro' }]}
                    {...register('defaultCurrency')}
                  />
                  <Select
                    label="Timezone"
                    options={[
                      { value: 'Asia/Jakarta', label: 'WIB (Jakarta)' },
                      { value: 'Asia/Makassar', label: 'WITA (Makassar)' },
                      { value: 'Asia/Jayapura', label: 'WIT (Jayapura)' },
                    ]}
                    {...register('timezone')}
                  />
                </div>
                <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
                  Simpan Perubahan
                </Button>
              </form>
            </Card>
          </motion.div>

          {/* Quick sections */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Lainnya</h3>
              <div className="space-y-2">
                {sections.map(({ icon: Icon, label, gradient }) => (
                  <button
                    key={label}
                    className="w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left"
                    style={{ background: 'var(--bg-base)', boxShadow: 'var(--shadow-flat)' }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-raised)' }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = 'var(--shadow-flat)' }}
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0" style={{ background: gradient }}>
                      <Icon size={16} />
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</span>
                  </button>
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Logout */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Button
              variant="danger"
              className="w-full"
              onClick={() => { logout(); window.location.href = '/login' }}
            >
              <LogOut size={16} /> Keluar dari Akun
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
