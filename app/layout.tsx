import type { Metadata } from 'next'
import './globals.css'
import Providers from '@/lib/providers'

export const metadata: Metadata = {
  title: 'Finance App — Personal Finance & Investment',
  description: 'Kelola keuangan dan investasi Anda dengan mudah',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
