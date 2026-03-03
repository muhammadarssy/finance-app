import { cn } from '@/lib/utils'

interface CardProps {
  children: React.ReactNode
  className?: string
  hoverable?: boolean
  onClick?: () => void
  style?: React.CSSProperties
  padding?: 'sm' | 'md' | 'lg' | 'none'
}

const paddingMap = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6' }

export function Card({ children, className, hoverable, onClick, style, padding = 'md' }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl',
        paddingMap[padding],
        hoverable && 'cursor-pointer transition-all duration-200',
        className
      )}
      style={{
        background: 'var(--bg-surface)',
        boxShadow: 'var(--shadow-raised)',
        ...(hoverable && { transition: 'box-shadow 200ms ease-out, transform 200ms ease-out' }),
        ...style,
      }}
      onClick={onClick}
      onMouseEnter={hoverable ? (e) => {
        e.currentTarget.style.boxShadow = 'var(--shadow-raised-hover)'
        e.currentTarget.style.transform = 'translateY(-2px)'
      } : undefined}
      onMouseLeave={hoverable ? (e) => {
        e.currentTarget.style.boxShadow = 'var(--shadow-raised)'
        e.currentTarget.style.transform = ''
      } : undefined}
    >
      {children}
    </div>
  )
}
