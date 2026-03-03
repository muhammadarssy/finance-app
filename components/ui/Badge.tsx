import { cn } from '@/lib/utils'

type BadgeVariant = 'income' | 'expense' | 'transfer' | 'warning' | 'info' | 'default'

const variantMap: Record<BadgeVariant, React.CSSProperties> = {
  income: { background: 'var(--success-soft)', color: 'var(--success-text)' },
  expense: { background: 'var(--danger-soft)', color: 'var(--danger-text)' },
  transfer: { background: 'var(--info-soft)', color: 'var(--info-text)' },
  warning: { background: 'var(--warning-soft)', color: 'var(--warning-text)' },
  info: { background: 'var(--info-soft)', color: 'var(--info-text)' },
  default: { background: 'var(--bg-sunken)', color: 'var(--text-secondary)' },
}

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

export function Badge({ variant = 'default', children, className }: BadgeProps) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold', className)}
      style={variantMap[variant]}
    >
      {children}
    </span>
  )
}

export function TransactionBadge({ type }: { type: string }) {
  const map: Record<string, { label: string; variant: BadgeVariant }> = {
    INCOME: { label: 'Pemasukan', variant: 'income' },
    EXPENSE: { label: 'Pengeluaran', variant: 'expense' },
    TRANSFER: { label: 'Transfer', variant: 'transfer' },
  }
  const { label, variant } = map[type] || { label: type, variant: 'default' }
  return <Badge variant={variant}>{label}</Badge>
}
