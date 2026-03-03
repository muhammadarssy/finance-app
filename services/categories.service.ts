import api from '@/lib/axios'
import type { Category, ApiResponse } from '@/types'

export const categoriesService = {
  list: (params?: { type?: string; includeChildren?: boolean; archived?: boolean }) =>
    api.get<ApiResponse<Category[]>>('/categories', { params }).then(r => r.data.data),
  get: (id: string) =>
    api.get<ApiResponse<Category>>(`/categories/${id}`).then(r => r.data.data),
  create: (data: Partial<Category>) =>
    api.post<ApiResponse<Category>>('/categories', data).then(r => r.data.data),
  update: (id: string, data: Partial<Category>) =>
    api.put<ApiResponse<Category>>(`/categories/${id}`, data).then(r => r.data.data),
  archive: (id: string, isArchived: boolean) =>
    api.patch<ApiResponse<Category>>(`/categories/${id}/archive`, { isArchived }).then(r => r.data.data),
}
