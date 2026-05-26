import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '@/types'

interface AuthState {
  token: string | null
  user: AuthUser | null
  isAuthenticated: boolean
  currentClinicId: string | null

  // Actions
  setAuth: (token: string, user: AuthUser) => void
  setUser: (user: AuthUser) => void
  setCurrentClinic: (clinicId: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      currentClinicId: null,

      setAuth: (token, user) => {
        // If user is EMPLOYEE, set currentClinicId from their employee record
        const clinicId = user.clinicId || null
        set({ token, user, isAuthenticated: true, currentClinicId: clinicId })
      },
      setUser: (user) => set({ user }),
      setCurrentClinic: (clinicId) => set({ currentClinicId: clinicId }),
      logout: () =>
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          currentClinicId: null,
        }),
    }),
    {
      name: 'dcms-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        currentClinicId: state.currentClinicId,
      }),
    }
  )
)
