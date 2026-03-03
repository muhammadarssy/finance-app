'use client'

import { forwardRef } from 'react'
import { Plus, ChevronDown } from 'lucide-react'

interface SelectWithCreateProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
  onClickCreate: () => void
  createTooltip?: string
}

export const SelectWithCreate = forwardRef<HTMLSelectElement, SelectWithCreateProps>(
  ({ label, error, options, onClickCreate, createTooltip = 'Buat Baru', className, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {label}
          </label>
        )}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <select
              ref={ref}
              className="w-full h-11 pl-4 pr-10 text-sm rounded-xl appearance-none outline-none cursor-pointer"
              style={{
                background: 'var(--bg-base)',
                color: 'var(--text-primary)',
                boxShadow: error
                  ? 'var(--shadow-sunken), 0 0 0 2px var(--danger-from)'
                  : 'var(--shadow-sunken)',
              }}
              {...props}
            >
              {options.map(o => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
          </div>
          <button
            type="button"
            onClick={onClickCreate}
            title={createTooltip}
            className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-opacity hover:opacity-90"
            style={{
              background: 'var(--primary-gradient)',
              color: '#fff',
              boxShadow: 'var(--shadow-flat)',
            }}
          >
            <Plus size={16} />
          </button>
        </div>
        {error && (
          <p className="text-xs font-medium" style={{ color: 'var(--danger-from)' }}>
            {error}
          </p>
        )}
      </div>
    )
  }
)
SelectWithCreate.displayName = 'SelectWithCreate'
