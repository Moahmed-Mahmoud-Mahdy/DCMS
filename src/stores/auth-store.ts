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
  _hydrateClinicId: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      currentClinicId: null,

      setAuth: (token, user) => {
        // For EMPLOYEE, clinicId comes directly from user.clinicId
        // For DOCTOR, clinicId is now set by the login API (first active clinic)
        // For SUPER_ADMIN, clinicId is null (they see all clinics)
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
      // Safety mechanism: after hydration from localStorage, if user is a DOCTOR
      // and currentClinicId is null, try to set it from the user's clinics array
      _hydrateClinicId: () => {
        const { user, currentClinicId } = get()
        if (user?.role === 'DOCTOR' && !currentClinicId && user.clinics && user.clinics.length > 0) {
          const activeClinic = user.clinics.find((c) => c.isActive)
          const clinicId = activeClinic?.id || user.clinics[0]?.id || null
          if (clinicId) {
            set({ currentClinicId: clinicId })
          }
        }
      },
    }),
    {
      name: 'dcms-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        currentClinicId: state.currentClinicId,
      }),
      onRehydrateStorage: () => (state) => {
        // After rehydration, fix clinicId for DOCTOR users
        if (state) {
          state._hydrateClinicId()
        }
      },
    }
  )
)
