'use client'

import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpRight, Wallet, TrendingUp, Receipt, Calendar } from 'lucide-react'
import Topbar from '@/components/layout/Topbar'
import { StatCard } from '@/components/ui/StatCard'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { SkeletonRow } from '@/components/ui/Skeleton'
import { AreaChart } from '@/components/charts/AreaChart'
import { DonutChart } from '@/components/charts/DonutChart'
import { reportsService } from '@/services/reports.service'
import { transactionsService } from '@/services/transactions.service'
import { billsService } from '@/services/bills.service'
import { formatCurrency, formatRelative } from '@/lib/utils'

const now = new Date()
const currentMonth = now.getMonth() + 1
const currentYear = now.getFullYear()

const chartData = [
  { name: 'Sep', income: 8500000, expense: 5200000 },
  { name: 'Okt', income: 9200000, expense: 6100000 },
  { name: 'Nov', income: 10000000, expense: 5800000 },
  { name: 'Des', income: 10000000, expense: 7200000 },
  { name: 'Jan', income: 12000000, expense: 6500000 },
  { name: 'Feb', income: 10500000, expense: 5900000 },
]

export default function DashboardPage() {
  const { data: monthly, isLoading: loadingMonthly } = useQuery({
    queryKey: ['reports', 'monthly', currentMonth, currentYear],
    queryFn: () => reportsService.monthly(currentMonth, currentYear),
  })

  const { data: txnData, isLoading: loadingTxn } = useQuery({
    queryKey: ['transactions', 'recent'],
    queryFn: () => transactionsService.list({ page: 1, limit: 5, sort: 'occurredAt:desc' }),
  })

  const { data: bills, isLoading: loadingBills } = useQuery({
    queryKey: ['bills', 'unpaid'],
    queryFn: () => billsService.list({ status: 'UNPAID' }),
  })

  const totalIncome = parseFloat(monthly?.totalIncome || '0')
  const totalExpense = parseFloat(monthly?.totalExpense || '0')
  const netSaving = parseFloat(monthly?.netSaving || '0')

  const expenseByCategory = monthly?.topExpenseCategories?.map((item, i) => ({
    name: item.category?.name || `Kategori ${i + 1}`,
    value: parseFloat(item.amount),
  })) || []

  const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }
  const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Dashboard" subtitle={`${now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`} />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {/* Stat Cards */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <motion.div variants={item}>
            <StatCard
              label="Total Pemasukan"
              value={formatCurrency(totalIncome)}
              delta={monthly?.savingRate}
              deltaLabel="vs bulan lalu"
              icon={<ArrowDownLeft size={20} />}
              iconGradient="var(--success-gradient)"
              valueColor="var(--success-from)"
              loading={loadingMonthly}
            />
          </motion.div>
          <motion.div variants={item}>
            <StatCard
              label="Total Pengeluaran"
              value={formatCurrency(totalExpense)}
              icon={<ArrowUpRight size={20} />}
              iconGradient="var(--danger-gradient)"
              valueColor="var(--danger-from)"
              loading={loadingMonthly}
            />
          </motion.div>
          <motion.div variants={item}>
            <StatCard
              label="Net Saving"
              value={formatCurrency(netSaving)}
              icon={<Wallet size={20} />}
              iconGradient="var(--primary-gradient)"
              loading={loadingMonthly}
            />
          </motion.div>
          <motion.div variants={item}>
            <StatCard
              label="Tagihan Tertunda"
              value={`${bills?.length || 0} tagihan`}
              icon={<Receipt size={20} />}
              iconGradient="var(--warning-gradient)"
              valueColor="var(--warning-from)"
              loading={loadingBills}
            />
          </motion.div>
        </motion.div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Income vs Expense Area Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            <Card>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Pemasukan vs Pengeluaran</h3>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>6 bulan terakhir</p>
                </div>
                <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: '#10B981' }} />
                    Masuk
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: '#F43F5E' }} />
                    Keluar
                  </span>
                </div>
              </div>
              <AreaChart data={chartData} />
            </Card>
          </motion.div>

          {/* Donut — Expense by category */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="h-full">
              <div className="mb-4">
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Distribusi Pengeluaran</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Bulan ini</p>
              </div>
              {expenseByCategory.length > 0 ? (
                <DonutChart data={expenseByCategory} />
              ) : (
                <div className="flex items-center justify-center h-32 text-sm" style={{ color: 'var(--text-muted)' }}>
                  Belum ada data pengeluaran
                </div>
              )}
            </Card>
          </motion.div>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent Transactions */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Transaksi Terbaru</h3>
                <a href="/transactions" className="text-xs font-semibold" style={{ color: 'var(--primary-from)' }}>Lihat semua</a>
              </div>
              {loadingTxn ? (
                <div className="space-y-1 divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                  {[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                  {txnData?.transactions?.map((txn) => (
                    <div key={txn.id} className="flex items-center gap-3 py-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          background: txn.type === 'INCOME' ? 'var(--success-gradient)'
                            : txn.type === 'EXPENSE' ? 'var(--danger-gradient)'
                            : 'var(--info-gradient)',
                          boxShadow: 'var(--shadow-flat)',
                        }}
                      >
                        <div className="w-6 h-6 rounded-lg bg-white flex items-center justify-center text-xs leading-none">
                          {txn.category?.icon || (txn.type === 'INCOME' ? '↓' : txn.type === 'EXPENSE' ? '↑' : '⇄')}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{txn.description}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatRelative(txn.occurredAt)}</p>
                      </div>
                      <span
                        className="text-sm font-bold font-mono-finance shrink-0"
                        style={{ color: txn.type === 'INCOME' ? 'var(--success-from)' : txn.type === 'EXPENSE' ? 'var(--danger-from)' : 'var(--info-from)' }}
                      >
                        {txn.type === 'INCOME' ? '+' : txn.type === 'EXPENSE' ? '-' : ''}
                        {formatCurrency(txn.amount)}
                      </span>
                    </div>
                  ))}
                  {!txnData?.transactions?.length && (
                    <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>Belum ada transaksi</p>
                  )}
                </div>
              )}
            </Card>
          </motion.div>

          {/* Upcoming Bills */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Tagihan Mendatang</h3>
                <a href="/bills" className="text-xs font-semibold" style={{ color: 'var(--primary-from)' }}>Lihat semua</a>
              </div>
              {loadingBills ? (
                <div className="space-y-1 divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                  {[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                  {bills?.slice(0, 5).map((bill) => {
                    const dueDate = new Date(bill.dueDate)
                    const daysLeft = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                    const isOverdue = daysLeft < 0
                    const isUrgent = daysLeft >= 0 && daysLeft <= 3
                    return (
                      <div key={bill.id} className="flex items-center gap-3 py-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            background: isOverdue ? 'var(--danger-soft)' : isUrgent ? 'var(--warning-soft)' : 'var(--info-soft)',
                            color: isOverdue ? 'var(--danger-text)' : isUrgent ? 'var(--warning-text)' : 'var(--info-text)',
                          }}
                        >
                          <Calendar size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{bill.name}</p>
                          <p className="text-xs" style={{ color: isOverdue ? 'var(--danger-from)' : 'var(--text-muted)' }}>
                            {isOverdue ? `Terlambat ${Math.abs(daysLeft)} hari` : daysLeft === 0 ? 'Jatuh tempo hari ini' : `${daysLeft} hari lagi`}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold font-mono-finance" style={{ color: 'var(--text-primary)' }}>
                            {formatCurrency(bill.amount)}
                          </p>
                          <Badge variant={isOverdue ? 'expense' : isUrgent ? 'warning' : 'info'}>
                            {isOverdue ? 'Terlambat' : isUrgent ? 'Segera' : 'Mendatang'}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                  {!bills?.length && (
                    <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>Tidak ada tagihan</p>
                  )}
                </div>
              )}
            </Card>
          </motion.div>
        </div>

        {/* Investment summary teaser */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <Card>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ background: 'var(--secondary-gradient)', boxShadow: 'var(--shadow-flat)' }}
                >
                  <TrendingUp size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Portofolio Investasi</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Pantau kinerja aset Anda</p>
                </div>
              </div>
              <a
                href="/investments/portfolio"
                className="text-sm font-semibold px-4 py-2 rounded-xl"
                style={{ background: 'var(--primary-gradient)', color: '#fff', boxShadow: 'var(--shadow-flat)' }}
              >
                Lihat Portofolio
              </a>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
