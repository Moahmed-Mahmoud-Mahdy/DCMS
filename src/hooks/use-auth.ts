'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import type { AuthUser, LoginResponse } from '@/types'

// Login mutation
export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth)

  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'فشل تسجيل الدخول')
      }
      return res.json() as Promise<LoginResponse>
    },
    onSuccess: (data) => {
      setAuth(data.token, data.user)
    },
  })
}

// Get current user
export function useCurrentUser() {
  const { token, isAuthenticated } = useAuthStore()

  return useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to fetch user')
      const data = await res.json()
      return data.user as AuthUser
    },
    enabled: !!token && isAuthenticated,
  })
}

// Change password mutation
export function useChangePassword() {
  const token = useAuthStore((s) => s.token)

  return useMutation({
    mutationFn: async (data: {
      currentPassword: string
      newPassword: string
    }) => {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'فشل تغيير كلمة المرور')
      }
      return res.json()
    },
  })
}

// Logout
export function useLogout() {
  const { token, logout } = useAuthStore()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
    },
    onSuccess: () => {
      logout()
      queryClient.clear()
    },
  })
}
