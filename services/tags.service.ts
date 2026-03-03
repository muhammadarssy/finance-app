import api from '@/lib/axios'
import type { Tag, ApiResponse } from '@/types'

export const tagsService = {
  list: () => api.get<ApiResponse<Tag[]>>('/tags').then(r => r.data.data),
  create: (data: { name: string; color?: string }) =>
    api.post<ApiResponse<Tag>>('/tags', data).then(r => r.data.data),
  update: (id: string, data: Partial<Tag>) =>
    api.put<ApiResponse<Tag>>(`/tags/${id}`, data).then(r => r.data.data),
  remove: (id: string) => api.delete(`/tags/${id}`),
}
