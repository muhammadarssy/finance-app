'use client'

import {
  AreaChart as ReAreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface AreaChartProps {
  data: { name: string; income?: number; expense?: number; value?: number }[]
  currency?: string
}

const CustomTooltip = ({ active, payload, label, currency }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; currency?: string }) => {
  if (active && payload?.length) {
    return (
      <div className="rounded-xl p-3 text-sm" style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-raised)', color: 'var(--text-primary)' }}>
        <p className="font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
        {payload.map(p => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name}: {formatCurrency(p.value, currency)}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export function AreaChart({ data, currency = 'IDR' }: AreaChartProps) {
  const hasIncomeExpense = data[0]?.income !== undefined

  return (
    <ResponsiveContainer width="100%" height={220}>
      <ReAreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="gradIncome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradExpense" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradValue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000000).toFixed(0)}jt`} />
        <Tooltip content={<CustomTooltip currency={currency} />} />
        {hasIncomeExpense ? (
          <>
            <Area type="monotone" dataKey="income" name="Pemasukan" stroke="#10B981" strokeWidth={2} fill="url(#gradIncome)" />
            <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#F43F5E" strokeWidth={2} fill="url(#gradExpense)" />
          </>
        ) : (
          <Area type="monotone" dataKey="value" name="Net Worth" stroke="#6366F1" strokeWidth={2} fill="url(#gradValue)" />
        )}
      </ReAreaChart>
    </ResponsiveContainer>
  )
}
