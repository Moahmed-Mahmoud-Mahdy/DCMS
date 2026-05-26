import { create } from 'zustand'

export type Page =
  | 'dashboard'
  | 'clinics' | 'clinic-detail'
  | 'employees' | 'roles'
  | 'patients' | 'patient-detail'
  | 'appointments'
  | 'services'
  | 'finance' | 'payments' | 'expenses' | 'cashbox'
  | 'inventory'
  | 'attendance' | 'payroll'
  | 'reports'
  | 'notifications'
  | 'audit-logs'
  | 'settings'
  | 'change-password'
  | 'doctors'
  | 'users'
  | 'booking'

interface NavigationState {
  currentPage: Page
  pageParams: Record<string, string>
  navigate: (page: Page, params?: Record<string, string>) => void
  goBack: () => void
  history: { page: Page; params: Record<string, string> }[]
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  currentPage: 'dashboard',
  pageParams: {},
  history: [],
  navigate: (page, params = {}) => {
    const state = get()
    set({
      history: [...state.history, { page: state.currentPage, params: state.pageParams }],
      currentPage: page,
      pageParams: params,
    })
  },
  goBack: () => {
    const state = get()
    if (state.history.length > 0) {
      const prev = state.history[state.history.length - 1]
      set({
        currentPage: prev.page,
        pageParams: prev.params,
        history: state.history.slice(0, -1),
      })
    }
  },
}))
