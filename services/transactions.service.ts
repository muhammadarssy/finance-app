import api from '@/lib/axios'
import type { Transaction, TransactionFilters, ApiResponse, TransactionsListResponse } from '@/types'

export const transactionsService = {
  list: (params?: TransactionFilters) =>
    api.get<ApiResponse<TransactionsListResponse>>('/transactions', { params })
      .then(r => r.data.data),            // → { transactions: [...], pagination: {...} }
  get: (id: string) =>
    api.get<ApiResponse<Transaction>>(`/transactions/${id}`).then(r => r.data.data),
  create: (data: Partial<Transaction>) =>
    api.post<ApiResponse<Transaction>>('/transactions', data).then(r => r.data.data),
  update: (id: string, data: Partial<Transaction>) =>
    api.put<ApiResponse<Transaction>>(`/transactions/${id}`, data).then(r => r.data.data),
  remove: (id: string) =>
    api.delete(`/transactions/${id}`),
}
