import api from '@/lib/axios'
import type { LoginPayload, RegisterPayload, AuthResponse, ApiResponse } from '@/types'

export const authService = {
  login: (data: LoginPayload) =>
    api.post<ApiResponse<AuthResponse>>('/auth/login', data).then(r => r.data.data),
  register: (data: RegisterPayload) =>
    api.post<ApiResponse<AuthResponse>>('/auth/register', data).then(r => r.data.data),
}
