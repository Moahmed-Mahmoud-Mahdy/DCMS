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

const MAX_HISTORY = 50

function parseHash(): { page: Page; params: Record<string, string> } {
  if (typeof window === 'undefined') return { page: 'dashboard', params: {} }
  const hash = window.location.hash.slice(1) // Remove #
  if (!hash) return { page: 'dashboard', params: {} }
  
  const [pagePart, ...paramParts] = hash.split('&')
  const page = pagePart as Page
  const params: Record<string, string> = {}
  
  for (const part of paramParts) {
    const [key, value] = part.split('=')
    if (key && value) {
      params[decodeURIComponent(key)] = decodeURIComponent(value)
    }
  }
  
  return { page, params }
}

function updateHash(page: Page, params: Record<string, string>) {
  if (typeof window === 'undefined') return
  let hash = page
  const entries = Object.entries(params)
  if (entries.length > 0) {
    hash += '&' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')
  }
  // Use pushState to create history entries so browser back/forward works
  const newUrl = window.location.pathname + window.location.search + '#' + hash
  window.history.pushState(null, '', newUrl)
}

export const useNavigationStore = create<NavigationState>((set, get) => {
  // Initialize from URL hash on first load
  const initial = typeof window !== 'undefined' ? parseHash() : { page: 'dashboard' as Page, params: {} }

  return {
    currentPage: initial.page,
    pageParams: initial.params,
    history: [],
    navigate: (page, params = {}) => {
      const state = get()
      // Don't push duplicate navigation
      if (page === state.currentPage && JSON.stringify(params) === JSON.stringify(state.pageParams)) return
      set({
        history: [...state.history.slice(-MAX_HISTORY), { page: state.currentPage, params: state.pageParams }],
        currentPage: page,
        pageParams: params,
      })
      updateHash(page, params)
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
        updateHash(prev.page, prev.params)
      }
    },
  }
})

// Listen for browser back/forward (popstate event)
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const { page, params } = parseHash()
    const state = useNavigationStore.getState()
    if (page !== state.currentPage || JSON.stringify(params) !== JSON.stringify(state.pageParams)) {
      // Push current state to history before going back
      useNavigationStore.setState({
        history: [...state.history.slice(-MAX_HISTORY), { page: state.currentPage, params: state.pageParams }],
        currentPage: page,
        pageParams: params,
      })
    }
  })
}
