'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { TrendingUp, User, Mail, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { authService } from '@/services/auth.service'
import { useAuthStore } from '@/stores/auth.store'

const schema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter'),
  email: z.string().email('Email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Password tidak cocok',
  path: ['confirmPassword'],
})
type FormData = z.infer<typeof schema>

export default function RegisterPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    try {
      const result = await authService.register({ name: data.name, email: data.email, password: data.password })
      setAuth(result.user, result.token)
      toast.success('Akun berhasil dibuat!')
      router.replace('/dashboard')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registrasi gagal'
      toast.error(message)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-sm"
    >
      <div className="rounded-2xl p-8" style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-raised)' }}>
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
            style={{ background: 'var(--primary-gradient)', boxShadow: 'var(--shadow-raised)' }}
          >
            <TrendingUp size={28} color="white" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Buat Akun</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Mulai kelola keuangan Anda</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Nama Lengkap" placeholder="John Doe" leftIcon={<User size={16} />}
            error={errors.name?.message} {...register('name')} />
          <Input label="Email" type="email" placeholder="email@example.com" leftIcon={<Mail size={16} />}
            error={errors.email?.message} {...register('email')} />
          <Input label="Password" type="password" placeholder="••••••••" leftIcon={<Lock size={16} />}
            error={errors.password?.message} {...register('password')} />
          <Input label="Konfirmasi Password" type="password" placeholder="••••••••" leftIcon={<Lock size={16} />}
            error={errors.confirmPassword?.message} {...register('confirmPassword')} />

          <Button type="submit" variant="primary" className="w-full mt-2" loading={isSubmitting}>
            Daftar
          </Button>
        </form>

        <p className="text-center text-sm mt-5" style={{ color: 'var(--text-muted)' }}>
          Sudah punya akun?{' '}
          <Link href="/login" className="font-semibold" style={{ color: 'var(--primary-from)' }}>
            Masuk
          </Link>
        </p>
      </div>
    </motion.div>
  )
}
