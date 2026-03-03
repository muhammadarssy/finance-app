import api from '@/lib/axios'
import type { MonthlyFinanceSummary, NetWorthReport, HealthScoreResult, ApiResponse } from '@/types'

export const reportsService = {
  monthly: (month: number, year: number) =>
    api.get<ApiResponse<MonthlyFinanceSummary>>('/reports/finance/monthly', { params: { month, year } }).then(r => r.data.data),
  budgetUsage: (month: number, year: number) =>
    api.get<ApiResponse<unknown>>('/reports/budget/usage', { params: { month, year } }).then(r => r.data.data),
  netWorth: (from: string, to: string, interval: 'day' | 'month' = 'month') =>
    api.get<ApiResponse<NetWorthReport>>('/reports/networth', { params: { from, to, interval } }).then(r => r.data.data),
  investPerformance: (from: string, to: string) =>
    api.get<ApiResponse<unknown>>('/reports/invest/performance', { params: { from, to } }).then(r => r.data.data),
  healthScore: () =>
    api.get<ApiResponse<HealthScoreResult>>('/reports/health-score').then(r => r.data.data),
}
