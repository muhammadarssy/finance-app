import api from '@/lib/axios'
import type { Budget, ApiResponse } from '@/types'

export const budgetsService = {
  getByMonth: (month: number, year: number) =>
    api.get<ApiResponse<Budget>>(`/budgets/current?month=${month}&year=${year}`).then(r => r.data.data),
  get: (id: string) => api.get<ApiResponse<Budget>>(`/budgets/${id}`).then(r => r.data.data),
  upsert: (data: { month: number; year: number; items: { categoryId: string; limit: string }[] }) =>
    api.put<ApiResponse<Budget>>('/budgets', {
      month: data.month,
      year: data.year,
      items: data.items.map(i => ({ categoryId: i.categoryId, limitAmount: parseFloat(i.limit) })),
    }).then(r => r.data.data),
  remove: (id: string) => api.delete(`/budgets/${id}`),
}
