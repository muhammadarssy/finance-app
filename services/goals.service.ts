import api from '@/lib/axios'
import type { Goal, ApiResponse } from '@/types'

export const goalsService = {
  list: () =>
    api.get<ApiResponse<Goal[]>>('/goals').then(r => r.data.data),
  get: (id: string) =>
    api.get<ApiResponse<Goal>>(`/goals/${id}`).then(r => r.data.data),
  create: (data: { name: string; targetAmount: number; savedAmount?: number; icon?: string; color?: string; deadline?: string; accountId?: string }) =>
    api.post<ApiResponse<Goal>>('/goals', data).then(r => r.data.data),
  update: (id: string, data: Partial<{ name: string; targetAmount: number; icon: string; color: string; deadline: string; accountId: string }>) =>
    api.put<ApiResponse<Goal>>(`/goals/${id}`, data).then(r => r.data.data),
  addAmount: (id: string, amount: number) =>
    api.post<ApiResponse<Goal>>(`/goals/${id}/add`, { amount }).then(r => r.data.data),
  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/goals/${id}`).then(r => r.data),
}
