import api from '@/lib/axios'
import type { Account, ApiResponse } from '@/types'

export const accountsService = {
  list: (params?: { type?: string; archived?: boolean }) =>
    api.get<ApiResponse<Account[]>>('/accounts', { params }).then(r => r.data.data),
  get: (id: string) =>
    api.get<ApiResponse<Account>>(`/accounts/${id}`).then(r => r.data.data),
  create: (data: Partial<Account>) =>
    api.post<ApiResponse<Account>>('/accounts', data).then(r => r.data.data),
  update: (id: string, data: Partial<Account>) =>
    api.put<ApiResponse<Account>>(`/accounts/${id}`, data).then(r => r.data.data),
  archive: (id: string, isArchived: boolean) =>
    api.patch<ApiResponse<Account>>(`/accounts/${id}/archive`, { isArchived }).then(r => r.data.data),
}
