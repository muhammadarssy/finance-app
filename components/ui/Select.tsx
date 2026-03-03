'use client'

import { forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</label>
        )}
        <div className="relative">
          <select
            ref={ref}
            className={cn('w-full h-11 pl-4 pr-10 text-sm rounded-xl appearance-none outline-none cursor-pointer', className)}
            style={{
              background: 'var(--bg-base)',
              color: 'var(--text-primary)',
              boxShadow: error ? 'var(--shadow-sunken), 0 0 0 2px var(--danger-from)' : 'var(--shadow-sunken)',
            }}
            {...props}
          >
            {options.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
        </div>
        {error && <p className="text-xs font-medium" style={{ color: 'var(--danger-from)' }}>{error}</p>}
      </div>
    )
  }
)
Select.displayName = 'Select'
