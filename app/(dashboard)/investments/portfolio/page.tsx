'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { TrendingUp, RefreshCw } from 'lucide-react'
import Topbar from '@/components/layout/Topbar'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { investmentsService } from '@/services/investments.service'
import { formatCurrency } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function PortfolioPage() {
  const qc = useQueryClient()

  const { data: portfolio, isLoading: loadingPortfolio } = useQuery({
    queryKey: ['portfolio'],
    queryFn: investmentsService.getPortfolio,
  })

  const { data: holdings, isLoading: loadingHoldings } = useQuery({
    queryKey: ['invest-holdings'],
    queryFn: () => investmentsService.listHoldings(),
  })

  const rebuildMutation = useMutation({
    mutationFn: investmentsService.rebuildHoldings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invest-holdings'] })
      qc.invalidateQueries({ queryKey: ['portfolio'] })
      toast.success('Holdings di-rebuild!')
    },
  })

  const totalValue = parseFloat(portfolio?.totalValue || '0')
  const totalCostBasis = parseFloat(portfolio?.totalCostBasis || '0')
  const unrealizedPL = parseFloat(portfolio?.unrealizedPL || '0')
  const isProfit = unrealizedPL >= 0

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Portofolio Investasi" subtitle="Overview semua aset" />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
        {/* Summary Hero */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div
            className="rounded-2xl p-6 text-white"
            style={{ background: 'var(--secondary-gradient)', boxShadow: 'var(--shadow-raised)' }}
          >
            <p className="text-sm opacity-80 mb-1">Total Nilai Portofolio (IDR)</p>
            <p className="text-4xl font-bold font-mono-finance mb-4">
              {formatCurrency(totalValue, 'IDR')}
            </p>
            <div className="flex gap-8 flex-wrap">
              <div>
                <p className="text-xs opacity-70">Total Diinvestasikan</p>
                <p className="text-lg font-semibold font-mono-finance">
                  {formatCurrency(totalCostBasis, 'IDR')}
                </p>
              </div>
              <div>
                <p className="text-xs opacity-70">Unrealized P&L</p>
                <p className="text-lg font-semibold font-mono-finance">
                  {isProfit ? '+' : ''}{formatCurrency(unrealizedPL, 'IDR')}
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Allocation Breakdown */}
        {portfolio?.allocationByCurrency && portfolio.allocationByCurrency.length > 1 && (
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--text-muted)' }}>
              Alokasi per Mata Uang (dalam IDR)
            </p>
            <div className="flex gap-4 flex-wrap">
              {portfolio.allocationByCurrency.map(item => (
                <div key={item.currency}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.currency}</p>
                  <p className="text-sm font-bold font-mono-finance" style={{ color: 'var(--text-primary)' }}>
                    {formatCurrency(parseFloat(item.value), 'IDR')}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Holdings</h2>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" loading={rebuildMutation.isPending} onClick={() => rebuildMutation.mutate()}>
              <RefreshCw size={14} /> Rebuild
            </Button>
            <a href="/investments/assets">
              <Button variant="primary" size="sm">Kelola Aset</Button>
            </a>
          </div>
        </div>

        {/* Holdings List */}
        {loadingHoldings ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : holdings?.length ? (
          <div className="space-y-3">
            {holdings.map((holding, idx) => {
              const costBasis = holding.costBasis ?? (parseFloat(holding.unitsTotal) * parseFloat(holding.avgBuyPrice))
              const currency = holding.asset?.currency || 'IDR'
              return (
                <motion.div
                  key={holding.assetId}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card hoverable>
                    <div className="flex items-center gap-4">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0"
                        style={{ background: 'var(--info-gradient)', boxShadow: 'var(--shadow-flat)' }}
                      >
                        {holding.asset?.symbol?.slice(0, 3)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{holding.asset?.name}</p>
                          <Badge variant="info">{holding.asset?.assetType}</Badge>
                          {currency !== 'IDR' && <Badge variant="warning">{currency}</Badge>}
                        </div>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {holding.unitsTotal} unit · Avg: {formatCurrency(parseFloat(holding.avgBuyPrice), currency)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold font-mono-finance" style={{ color: 'var(--text-primary)' }}>
                          {formatCurrency(costBasis, currency)}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          Cost basis
                        </p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
            <TrendingUp size={40} strokeWidth={1} className="mx-auto mb-3" />
            <p className="text-sm">Belum ada holdings</p>
            <p className="text-xs mt-1">Tambah transaksi BUY untuk mulai</p>
          </div>
        )}
      </div>
    </div>
  )
}
