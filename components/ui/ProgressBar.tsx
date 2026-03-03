'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number
  max?: number
  label?: string
  showPercent?: boolean
  className?: string
  height?: number
}

function getGradient(percent: number): string {
  if (percent >= 90) return 'var(--danger-gradient)'
  if (percent >= 70) return 'var(--warning-gradient)'
  return 'var(--success-gradient)'
}

export function ProgressBar({ value, max = 100, label, showPercent = true, className, height = 8 }: ProgressBarProps) {
  const percent = Math.min((value / max) * 100, 100)
  const [width, setWidth] = useState(0)
  const mounted = useRef(false)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      requestAnimationFrame(() => setWidth(percent))
    } else {
      setWidth(percent)
    }
  }, [percent])

  return (
    <div className={cn('w-full', className)}>
      {(label || showPercent) && (
        <div className="flex justify-between items-center mb-1.5">
          {label && <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</span>}
          {showPercent && (
            <span
              className="text-xs font-semibold"
              style={{ color: percent >= 90 ? 'var(--danger-from)' : percent >= 70 ? 'var(--warning-from)' : 'var(--success-from)' }}
            >
              {percent.toFixed(0)}%
            </span>
          )}
        </div>
      )}
      <div
        className="w-full rounded-full overflow-hidden"
        style={{
          height,
          background: 'var(--bg-base)',
          boxShadow: 'var(--shadow-sunken)',
        }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${width}%`,
            background: getGradient(percent),
            transition: 'width 600ms ease-out',
          }}
        />
      </div>
    </div>
  )
}
