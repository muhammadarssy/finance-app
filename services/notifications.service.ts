import api from '@/lib/axios'
import { ApiResponse, NotificationsResponse } from '@/types'

export const notificationsService = {
  getAll: async (): Promise<NotificationsResponse> => {
    const res = await api.get<ApiResponse<NotificationsResponse>>('/notifications')
    return res.data.data
  },

  markRead: async (keys: string[]): Promise<void> => {
    await api.patch('/notifications/read', { keys })
  },

  markAllRead: async (): Promise<void> => {
    await api.patch('/notifications/read-all')
  },
}
