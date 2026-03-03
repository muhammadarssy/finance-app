'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, BarChart2, TrendingUp, Download, ShieldCheck } from 'lucide-react'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { AreaChart } from '@/components/charts/AreaChart'
import { DonutChart } from '@/components/charts/DonutChart'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { reportsService } from '@/services/reports.service'
import { formatCurrency } from '@/lib/utils'

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace('/api/v1', '') || 'http://localhost:3000'

async function downloadFile(path: string, filename: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) return
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

export default function ReportsPage() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())

  const prevMonth = () => { if (month === 1) { setMonth(12); setYear(y => y - 1) } else setMonth(m => m - 1) }
  const nextMonth = () => { if (month === 12) { setMonth(1); setYear(y => y + 1) } else setMonth(m => m + 1) }

  const { data: monthly, isLoading: loadingMonthly } = useQuery({
    queryKey: ['reports-monthly', month, year],
    queryFn: () => reportsService.monthly(month, year),
  })

  const { data: netWorth } = useQuery({
    queryKey: ['reports-networth'],
    queryFn: () => reportsService.netWorth(`${year - 1}-01-01`, `${year}-12-31`, 'month'),
  })

  const { data: healthScore } = useQuery({
    queryKey: ['reports-health-score'],
    queryFn: reportsService.healthScore,
  })

  const totalIncome = parseFloat(monthly?.totalIncome || '0')
  const totalExpense = parseFloat(monthly?.totalExpense || '0')
  const netSaving = parseFloat(monthly?.netSaving || '0')
  const savingRate = monthly?.savingRate || 0

  const expenseCategories = monthly?.topExpenseCategories?.map(item => ({
    name: item.category?.name || 'Lainnya',
    value: parseFloat(item.amount),
  })) || []

  const netWorthChartData = netWorth?.timeline?.map(p => ({
    name: p.period,
    value: parseFloat(p.netWorth),
  })) || []

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Laporan Keuangan" subtitle={`${MONTHS_FULL[month - 1]} ${year}`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
        {/* Month Navigator */}
        <div className="flex items-center justify-between">
          <Button variant="secondary" size="sm" onClick={prevMonth}><ChevronLeft size={16} /></Button>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{MONTHS_FULL[month - 1]} {year}</h2>
          <Button variant="secondary" size="sm" onClick={nextMonth}><ChevronRight size={16} /></Button>
        </div>

        {/* Summary Cards */}
        {loadingMonthly ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card style={{ borderLeft: '3px solid var(--success-from)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Pemasukan</p>
              <p className="text-2xl font-bold font-mono-finance mt-1" style={{ color: 'var(--success-from)' }}>{formatCurrency(totalIncome)}</p>
            </Card>
            <Card style={{ borderLeft: '3px solid var(--danger-from)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Pengeluaran</p>
              <p className="text-2xl font-bold font-mono-finance mt-1" style={{ color: 'var(--danger-from)' }}>{formatCurrency(totalExpense)}</p>
            </Card>
            <Card style={{ borderLeft: '3px solid var(--primary-from)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Net Saving</p>
              <p className="text-2xl font-bold font-mono-finance mt-1" style={{ color: netSaving >= 0 ? 'var(--success-from)' : 'var(--danger-from)' }}>
                {netSaving >= 0 ? '+' : ''}{formatCurrency(netSaving)}
              </p>
            </Card>
          </motion.div>
        )}

        {/* Saving Rate */}
        {monthly && (
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Saving Rate</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Persentase pemasukan yang berhasil ditabung</p>
              </div>
              <span className="text-2xl font-bold font-mono-finance" style={{ color: savingRate >= 20 ? 'var(--success-from)' : savingRate >= 10 ? 'var(--warning-from)' : 'var(--danger-from)' }}>
                {savingRate.toFixed(1)}%
              </span>
            </div>
            <ProgressBar value={savingRate} max={100} showPercent={false} height={10} />
          </Card>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Expense by Category */}
          <Card>
            <div className="mb-4">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Top Pengeluaran per Kategori</h3>
            </div>
            {expenseCategories.length > 0 ? (
              <DonutChart data={expenseCategories} />
            ) : (
              <div className="flex items-center justify-center h-32" style={{ color: 'var(--text-muted)' }}>
                <p className="text-sm">Tidak ada data</p>
              </div>
            )}
          </Card>

          {/* Net Worth Trend */}
          <Card>
            <div className="mb-4">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Tren Net Worth</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>12 bulan terakhir</p>
            </div>
            {netWorthChartData.length > 0 ? (
              <AreaChart data={netWorthChartData} />
            ) : (
              <div className="flex items-center justify-center h-32" style={{ color: 'var(--text-muted)' }}>
                <p className="text-sm">Tidak ada data</p>
              </div>
            )}
          </Card>
        </div>

        {/* Financial Health Score */}
        {healthScore && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck size={18} style={{ color: 'var(--primary-from)' }} />
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Skor Kesehatan Keuangan</h3>
            </div>
            <div className="flex items-center gap-6 mb-4">
              <div className="flex flex-col items-center">
                <span
                  className="text-5xl font-bold font-mono-finance"
                  style={{
                    color: healthScore.score >= 70 ? 'var(--success-from)'
                      : healthScore.score >= 55 ? 'var(--warning-from)'
                      : 'var(--danger-from)'
                  }}
                >
                  {healthScore.score}
                </span>
                <span
                  className="text-lg font-bold mt-1"
                  style={{
                    color: healthScore.score >= 70 ? 'var(--success-from)'
                      : healthScore.score >= 55 ? 'var(--warning-from)'
                      : 'var(--danger-from)'
                  }}
                >
                  Grade {healthScore.grade}
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>dari 100</span>
              </div>
              <div className="flex-1 space-y-2">
                {[
                  { key: 'savingRate', label: 'Saving Rate' },
                  { key: 'emergencyFund', label: 'Dana Darurat' },
                  { key: 'debtRatio', label: 'Debt Ratio' },
                  { key: 'budgetAdherence', label: 'Budget' },
                ].map(({ key, label }) => {
                  const comp = healthScore.components[key as keyof typeof healthScore.components]
                  return (
                    <div key={key}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{comp.score}/25</span>
                      </div>
                      <ProgressBar value={comp.score} max={25} showPercent={false} height={5} />
                    </div>
                  )
                })}
              </div>
            </div>
            {healthScore.tips.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Tips:</p>
                {healthScore.tips.map((tip, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <span className="text-xs mt-0.5" style={{ color: 'var(--warning-from)' }}>•</span>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{tip}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Export */}
        <Card>
          <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Export Data</h3>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary" size="sm"
              onClick={() => downloadFile(`/export/transactions.csv?from=${year}-01-01&to=${year}-12-31`, `transaksi-${year}.csv`)}
            >
              <Download size={14} /> Transaksi (CSV)
            </Button>
            <Button
              variant="secondary" size="sm"
              onClick={() => downloadFile(`/export/invest-transactions.csv?from=${year}-01-01&to=${year}-12-31`, `investasi-${year}.csv`)}
            >
              <TrendingUp size={14} /> Investasi (CSV)
            </Button>
            <Button
              variant="secondary" size="sm"
              onClick={() => downloadFile('/backup/export.json', `backup-${new Date().toISOString().slice(0, 10)}.json`)}
            >
              <BarChart2 size={14} /> Backup (JSON)
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
