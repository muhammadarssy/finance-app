'use client'

import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className, type, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false)
    const isPassword = type === 'password'
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3 flex items-center" style={{ color: 'var(--text-muted)' }}>
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            type={inputType}
            className={cn(
              'w-full h-11 text-sm outline-none transition-all duration-200',
              'rounded-xl placeholder:text-[color:var(--text-muted)]',
              leftIcon ? 'pl-10' : 'pl-4',
              isPassword || rightIcon ? 'pr-10' : 'pr-4',
              className
            )}
            style={{
              background: 'var(--bg-base)',
              color: 'var(--text-primary)',
              boxShadow: error ? 'var(--shadow-sunken), 0 0 0 2px var(--danger-from)' : 'var(--shadow-sunken)',
            }}
            onFocus={(e) => {
              e.currentTarget.style.boxShadow = `var(--shadow-sunken), 0 0 0 2px var(--primary-from)`
              props.onFocus?.(e)
            }}
            onBlur={(e) => {
              e.currentTarget.style.boxShadow = error
                ? 'var(--shadow-sunken), 0 0 0 2px var(--danger-from)'
                : 'var(--shadow-sunken)'
              props.onBlur?.(e)
            }}
            {...props}
          />
          {(isPassword || rightIcon) && (
            <span className="absolute right-3 flex items-center" style={{ color: 'var(--text-muted)' }}>
              {isPassword ? (
                <button type="button" onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              ) : rightIcon}
            </span>
          )}
        </div>
        {error && <p className="text-xs font-medium" style={{ color: 'var(--danger-from)' }}>{error}</p>}
        {hint && !error && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{hint}</p>}
      </div>
    )
  }
)

Input.displayName = 'Input'
