'use client'

import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Card } from './Card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string
  delta?: number
  deltaLabel?: string
  icon: React.ReactNode
  iconGradient?: string
  valueColor?: string
  loading?: boolean
}

export function StatCard({
  label, value, delta, deltaLabel, icon, iconGradient, valueColor, loading
}: StatCardProps) {
  const isPositive = delta !== undefined && delta > 0
  const isNegative = delta !== undefined && delta < 0
  const deltaColor = isPositive ? 'var(--success-from)' : isNegative ? 'var(--danger-from)' : 'var(--text-muted)'
  const DeltaIcon = isPositive ? TrendingUp : isNegative ? TrendingDown : Minus

  if (loading) {
    return (
      <Card>
        <div className="animate-pulse space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl" style={{ background: 'var(--bg-sunken)' }} />
            <div className="flex-1 space-y-2">
              <div className="h-3 rounded-full w-2/3" style={{ background: 'var(--bg-sunken)' }} />
              <div className="h-6 rounded-full w-1/2" style={{ background: 'var(--bg-sunken)' }} />
            </div>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <div className="flex items-start gap-4">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
          style={{
            background: iconGradient || 'var(--primary-gradient)',
            boxShadow: 'var(--shadow-flat)',
          }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium mb-1 truncate" style={{ color: 'var(--text-muted)' }}>{label}</p>
          <p
            className={cn('text-xl font-bold font-mono-finance leading-tight')}
            style={{ color: valueColor || 'var(--text-primary)' }}
          >
            {value}
          </p>
          {delta !== undefined && (
            <div className="flex items-center gap-1 mt-1">
              <DeltaIcon size={12} style={{ color: deltaColor }} />
              <span className="text-xs font-medium" style={{ color: deltaColor }}>
                {isPositive ? '+' : ''}{delta.toFixed(1)}%
              </span>
              {deltaLabel && (
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{deltaLabel}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
