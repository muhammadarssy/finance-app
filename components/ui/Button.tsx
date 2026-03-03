'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success'
type Size = 'sm' | 'md' | 'lg' | 'icon'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  children: React.ReactNode
}

const variantStyles: Record<Variant, React.CSSProperties> = {
  primary: { background: 'var(--primary-gradient)', color: '#fff' },
  secondary: { background: 'var(--bg-surface)', color: 'var(--text-primary)' },
  ghost: { background: 'transparent', color: 'var(--text-secondary)' },
  danger: { background: 'var(--danger-gradient)', color: '#fff' },
  success: { background: 'var(--success-gradient)', color: '#fff' },
}

const sizeClasses: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-5 text-sm gap-2',
  lg: 'h-12 px-7 text-base gap-2.5',
  icon: 'h-9 w-9 p-0',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', loading, className, children, style, ...props }, ref) => {
    const isGhost = variant === 'ghost'

    return (
      <button
        ref={ref}
        disabled={loading || props.disabled}
        className={cn(
          'inline-flex items-center justify-center font-semibold rounded-xl',
          'transition-all duration-200 cursor-pointer select-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2',
          'active:scale-[0.97]',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
          sizeClasses[size],
          className
        )}
        style={{
          ...variantStyles[variant],
          boxShadow: isGhost ? 'none' : 'var(--shadow-raised)',
          ...style,
        }}
        onMouseEnter={(e) => {
          if (!props.disabled && !loading && !isGhost) {
            e.currentTarget.style.boxShadow = 'var(--shadow-raised-hover)'
            e.currentTarget.style.transform = 'translateY(-1px)'
          }
          props.onMouseEnter?.(e)
        }}
        onMouseLeave={(e) => {
          if (!isGhost) {
            e.currentTarget.style.boxShadow = 'var(--shadow-raised)'
            e.currentTarget.style.transform = ''
          }
          props.onMouseLeave?.(e)
        }}
        onMouseDown={(e) => {
          if (!isGhost) {
            e.currentTarget.style.boxShadow = 'var(--shadow-pressed)'
            e.currentTarget.style.transform = 'scale(0.97)'
          }
          props.onMouseDown?.(e)
        }}
        onMouseUp={(e) => {
          if (!isGhost) {
            e.currentTarget.style.boxShadow = 'var(--shadow-raised)'
            e.currentTarget.style.transform = ''
          }
          props.onMouseUp?.(e)
        }}
        {...props}
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
        ) : children}
      </button>
    )
  }
)

Button.displayName = 'Button'
