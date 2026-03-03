import api from '@/lib/axios'
import type { Debt, DebtPayment, ApiResponse } from '@/types'

export const debtsService = {
  list: (params?: { type?: string; status?: string }) =>
    api.get<ApiResponse<Debt[]>>('/debts', { params }).then(r => r.data.data),
  get: (id: string) => api.get<ApiResponse<Debt>>(`/debts/${id}`).then(r => r.data.data),
  create: (data: Partial<Debt>) => api.post<ApiResponse<Debt>>('/debts', data).then(r => r.data.data),
  update: (id: string, data: Partial<Debt>) =>
    api.put<ApiResponse<Debt>>(`/debts/${id}`, data).then(r => r.data.data),
  remove: (id: string) => api.delete(`/debts/${id}`),
  addPayment: (id: string, data: Partial<DebtPayment>) =>
    api.post<ApiResponse<DebtPayment>>(`/debts/${id}/payments`, data).then(r => r.data.data),
  close: (id: string) =>
    api.patch<ApiResponse<Debt>>(`/debts/${id}/close`, { status: 'CLOSED' }).then(r => r.data.data),
}
