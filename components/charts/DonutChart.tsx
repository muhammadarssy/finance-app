'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency } from '@/lib/utils'

const COLORS = ['#6366F1', '#F43F5E', '#10B981', '#F59E0B', '#0EA5E9', '#8B5CF6', '#06B6D4', '#EC4899']

interface DonutChartProps {
  data: { name: string; value: number }[]
  currency?: string
}

const CustomTooltip = ({ active, payload, currency }: { active?: boolean; payload?: { name: string; value: number }[]; currency?: string }) => {
  if (active && payload?.length) {
    return (
      <div className="rounded-xl p-3 text-sm" style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-raised)' }}>
        <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{payload[0].name}</p>
        <p style={{ color: 'var(--text-secondary)' }}>{formatCurrency(payload[0].value, currency)}</p>
      </div>
    )
  }
  return null
}

export function DonutChart({ data, currency = 'IDR' }: DonutChartProps) {
  return (
    <div className="flex gap-4 items-center">
      <ResponsiveContainer width={160} height={160}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip currency={currency} />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex-1 space-y-2">
        {data.slice(0, 5).map((item, i) => (
          <div key={item.name} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="text-xs truncate flex-1" style={{ color: 'var(--text-secondary)' }}>{item.name}</span>
            <span className="text-xs font-semibold font-mono-finance" style={{ color: 'var(--text-primary)' }}>
              {formatCurrency(item.value, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
