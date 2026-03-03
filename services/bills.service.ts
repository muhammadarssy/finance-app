import api from '@/lib/axios'
import type { Bill, ApiResponse } from '@/types'

export const billsService = {
  list: (params?: { status?: string; from?: string; to?: string }) =>
    api.get<ApiResponse<Bill[]>>('/bills', { params }).then(r => r.data.data),
  get: (id: string) => api.get<ApiResponse<Bill>>(`/bills/${id}`).then(r => r.data.data),
  create: (data: Partial<Bill>) => api.post<ApiResponse<Bill>>('/bills', data).then(r => r.data.data),
  update: (id: string, data: Partial<Bill>) =>
    api.put<ApiResponse<Bill>>(`/bills/${id}`, data).then(r => r.data.data),
  pay: (id: string, data: { paidAt: string; amountPaid: string; transactionId?: string }) =>
    api.post<ApiResponse<Bill>>(`/bills/${id}/pay`, data).then(r => r.data.data),
  remove: (id: string) => api.delete(`/bills/${id}`),
}
