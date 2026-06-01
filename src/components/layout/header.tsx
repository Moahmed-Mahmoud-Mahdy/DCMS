'use client'

import { useState, useEffect } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useNavigationStore, type Page } from '@/stores/navigation-store'
import { useAuthStore } from '@/stores/auth-store'
import { useLogout } from '@/hooks/use-auth'
import { GlobalSearch, useGlobalSearchShortcut } from '@/components/layout/global-search'
import {
  Menu,
  Bell,
  Search,
  ChevronLeft,
  User,
  Lock,
  LogOut,
  Building2,
  Moon,
  Sun,
  Check,
  ArrowLeft,
  ChevronDown,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { useTheme } from 'next-themes'
import { useLanguageStore } from '@/stores/language-store'
import { LanguageToggle } from '@/components/layout/language-toggle'
import { motion, AnimatePresence } from 'framer-motion'

const pageTitlesMap: Record<Page, string> = {
  dashboard: 'pages.dashboard',
  clinics: 'pages.clinics',
  'clinic-detail': 'pages.clinicDetail',
  employees: 'pages.employees',
  roles: 'pages.roles',
  patients: 'pages.patients',
  'patient-detail': 'pages.patientDetail',
  appointments: 'pages.appointments',
  services: 'pages.services',
  finance: 'pages.finance',
  payments: 'pages.payments',
  expenses: 'pages.expenses',
  cashbox: 'pages.cashbox',
  inventory: 'pages.inventory',
  attendance: 'pages.attendance',
  payroll: 'pages.payroll',
  reports: 'pages.reports',
  notifications: 'pages.notifications',
  'audit-logs': 'pages.auditLogs',
  settings: 'pages.settings',
  'change-password': 'pages.changePassword',
  doctors: 'pages.doctors',
}

// ── Time-ago formatter (Arabic) ──────────────────────────────────────
function timeAgo(dateStr: string): string {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.max(0, now - then)
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return 'الآن'
  if (minutes < 60) return `منذ ${minutes} د`
  if (hours < 24) return `منذ ${hours} س`
  if (days < 7) return `منذ ${days} ي`
  return new Date(dateStr).toLocaleDateString('ar-SA')
}

// ── Notification type color ──────────────────────────────────────────
const notifDotColor: Record<string, string> = {
  APPOINTMENT: 'bg-sky-500',
  INVENTORY: 'bg-amber-500',
  PAYMENT: 'bg-emerald-500',
  SYSTEM: 'bg-slate-400',
}

interface HeaderProps {
  onMenuToggle: () => void
  isSidebarCollapsed?: boolean
  onToggleSidebarCollapse?: () => void
}

export function Header({ onMenuToggle, isSidebarCollapsed, onToggleSidebarCollapse }: HeaderProps) {
  const { currentPage, navigate } = useNavigationStore()
  const { user, token, currentClinicId, setCurrentClinic } = useAuthStore()
  const logoutMutation = useLogout()
  const queryClient = useQueryClient()
  const { theme, setTheme } = useTheme()
  const { t, dir, language } = useLanguageStore()
  const [scrolled, setScrolled] = useState(false)
  const { open: searchOpen, setOpen: setSearchOpen } = useGlobalSearchShortcut()
  const [notifOpen, setNotifOpen] = useState(false)
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false)

  const pageTitles: Record<Page, string> = Object.fromEntries(
    Object.entries(pageTitlesMap).map(([key, val]) => [key, t(val)])
  ) as Record<Page, string>

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? t('roles.superAdmin')
      : user?.role === 'DOCTOR'
        ? t('roles.doctor')
        : t('roles.employee')

  // Use clinics from the auth store (populated at login for DOCTOR role)
  const doctorClinics = user?.role === 'DOCTOR' ? (user.clinics || []) : []

  // Fetch clinics for doctor users as fallback (if not in auth store)
  const { data: fetchedClinics } = useQuery({
    queryKey: ['header-clinics', user?.id],
    queryFn: async () => {
      const res = await fetch('/api/clinics', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<Array<{ id: string; name: string; nameEn?: string; isActive: boolean }>>
    },
    enabled: !!token && (user?.role === 'DOCTOR' && doctorClinics.length === 0),
  })

  // SUPER_ADMIN: Fetch ALL clinics in the system
  const { data: allClinics } = useQuery({
    queryKey: ['all-clinics'],
    queryFn: async () => {
      const res = await fetch('/api/clinics?all=true', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const data = await res.json()
      // API may return array directly or { clinics: [...] }
      return Array.isArray(data) ? data : (data.clinics || [])
    },
    enabled: !!token && user?.role === 'SUPER_ADMIN',
  })

  // Merge: prefer auth store clinics, fallback to fetched, or all clinics for super admin
  const clinics = user?.role === 'SUPER_ADMIN'
    ? (allClinics || [])
    : doctorClinics.length > 0
      ? doctorClinics
      : (fetchedClinics || [])

  // ── Fetch unread notification count with polling ──────────────────
  const { data: notifCount } = useQuery({
    queryKey: ['notification-count', currentClinicId],
    queryFn: async () => {
      if (!currentClinicId) return 0
      const res = await fetch(`/api/notifications?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return 0
      const notifs = await res.json() as Array<{ isRead: boolean }>
      return notifs.filter((n) => !n.isRead).length
    },
    enabled: !!token && !!currentClinicId,
    refetchInterval: 30000,
  })

  // ── Fetch recent unread notifications for popover ─────────────────
  const { data: recentNotifs } = useQuery({
    queryKey: ['notifications-recent', currentClinicId],
    queryFn: async () => {
      if (!currentClinicId) return []
      const res = await fetch(`/api/notifications?clinicId=${currentClinicId}&unreadOnly=true&limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<Array<{ id: string; title: string; message: string; type: string; createdAt: string; isRead: boolean }>>
    },
    enabled: !!token && !!currentClinicId && notifOpen,
    refetchInterval: 30000,
  })

  // ── Mark single notification as read ──────────────────────────────
  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-count'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-recent'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const handleClinicChange = (clinicId: string) => {
    setCurrentClinic(clinicId)
    // Invalidate all clinic-specific queries to refresh data
    queryClient.invalidateQueries()
  }

  // Scroll listener for shadow
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header className={`sticky top-0 z-30 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b px-3 sm:px-4 lg:px-6 h-16 flex items-center gap-2 sm:gap-4 transition-shadow duration-300 ${scrolled ? 'shadow-md' : ''}`}>
      {/* Desktop: Sidebar collapse toggle */}
      {onToggleSidebarCollapse && (
        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:flex h-9 w-9 shrink-0"
          onClick={onToggleSidebarCollapse}
          title={isSidebarCollapsed ? (language === 'ar' ? 'توسيع القائمة (Ctrl+B)' : 'Expand menu (Ctrl+B)') : (language === 'ar' ? 'طي القائمة (Ctrl+B)' : 'Collapse menu (Ctrl+B)')}
        >
          {isSidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </Button>
      )}

      {/* Mobile menu button - touch-friendly 44px target */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden h-11 w-11 shrink-0"
        onClick={onMenuToggle}
      >
        <Menu className="w-5 h-5" />
      </Button>

      {/* Breadcrumb - hidden on small screens, wraps properly on medium+ */}
      <Breadcrumb className="hidden sm:flex min-w-0">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate('dashboard')} className="cursor-pointer whitespace-nowrap">
              {t('pages.home')}
            </BreadcrumbLink>
          </BreadcrumbItem>
          {currentPage !== 'dashboard' && (
            <>
              <BreadcrumbSeparator>
                <ChevronLeft className="h-4 w-4" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage className="whitespace-nowrap">{pageTitles[currentPage]}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      {/* Page title on mobile */}
      <h2 className="text-base font-semibold sm:hidden truncate max-w-[140px]">
        {pageTitles[currentPage]}
      </h2>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Desktop: Clinic Selector */}
      {(user?.role === 'DOCTOR' || user?.role === 'SUPER_ADMIN') && clinics && clinics.length > 0 && (
        <Select
          value={currentClinicId || ''}
          onValueChange={handleClinicChange}
        >
          <SelectTrigger className="hidden md:flex w-44 h-9 min-w-[176px]">
            <Building2 className="w-4 h-4 text-emerald-600 ml-1 shrink-0" />
            <SelectValue placeholder={t('common.chooseClinic')} />
          </SelectTrigger>
          <SelectContent>
            {clinics.map((clinic) => (
              <SelectItem key={clinic.id} value={clinic.id}>
                {clinic.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Desktop: Search Trigger */}
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="hidden md:flex items-center gap-2 h-9 px-3 rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors text-sm text-muted-foreground w-64 cursor-pointer"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-right">{language === 'ar' ? 'بحث في المرضى، المواعيد...' : 'Search patients, appointments...'}</span>
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          Ctrl+K
        </kbd>
      </button>

      {/* Mobile: More button to open slide-down panel */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden h-11 w-11 shrink-0"
        onClick={() => setMobilePanelOpen(!mobilePanelOpen)}
      >
        <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${mobilePanelOpen ? 'rotate-180' : ''}`} />
      </Button>

      {/* Desktop: Theme Toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="hidden sm:flex h-9 w-9"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">{t('common.toggleTheme')}</span>
      </Button>

      {/* Desktop: Language Toggle */}
      <div className="hidden sm:block">
        <LanguageToggle />
      </div>

      {/* Desktop: Notification Bell */}
      <Popover open={notifOpen} onOpenChange={setNotifOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9 shrink-0"
          >
            <Bell className={`w-5 h-5 transition-transform ${(notifCount && notifCount > 0) ? 'animate-pulse' : ''}`} />
            {notifCount && notifCount > 0 ? (
              <Badge className="absolute -top-1 -left-1 h-5 min-w-[20px] rounded-full p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-0">
                {notifCount > 9 ? '9+' : notifCount}
              </Badge>
            ) : null}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-80 p-0 overflow-hidden"
          dir={dir}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b bg-gradient-to-l from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-600" />
              <h3 className="font-semibold text-sm">{t('pages.notifications')}</h3>
            </div>
            {notifCount && notifCount > 0 && (
              <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                {notifCount} {t('common.unread')}
              </Badge>
            )}
          </div>

          {/* Recent notifications list */}
          <div className="max-h-72 overflow-y-auto custom-scrollbar">
            {!recentNotifs || recentNotifs.length === 0 ? (
              <div className="py-8 text-center">
                <Bell className="w-10 h-10 mx-auto text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground mt-2">{t('common.noNewNotifications')}</p>
              </div>
            ) : (
              <div className="divide-y">
                {recentNotifs.map((notif) => (
                  <div
                    key={notif.id}
                    className="flex items-start gap-2.5 p-3 hover:bg-muted/50 transition-colors"
                  >
                    {/* Type dot */}
                    <span className={`w-2 h-2 rounded-full mt-2 shrink-0 ${notifDotColor[notif.type] || 'bg-slate-400'}`} />
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-tight truncate">{notif.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{notif.message}</p>
                      <p className="text-[10px] text-muted-foreground/70 mt-1">{timeAgo(notif.createdAt)}</p>
                    </div>
                    {/* Mark as read button */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0 text-muted-foreground hover:text-emerald-600"
                      onClick={(e) => {
                        e.stopPropagation()
                        markReadMutation.mutate(notif.id)
                      }}
                      title={t('common.markAsRead')}
                    >
                      <Check className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer - View All link */}
          <div className="border-t">
            <Button
              variant="ghost"
              className="w-full justify-center gap-1.5 text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 h-10 rounded-none"
              onClick={() => {
                setNotifOpen(false)
                navigate('notifications')
              }}
            >
              {t('common.viewAll')}
              <ArrowLeft className="w-3.5 h-3.5" />
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {/* User dropdown */}
      <DropdownMenu dir={dir}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex items-center gap-2 px-2 min-h-[44px] sm:min-h-0">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-bold">
                {user?.name?.charAt(0) || 'م'}
              </AvatarFallback>
            </Avatar>
            <div className={`hidden sm:block ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{roleLabel}</p>
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel>
            <div className="flex flex-col">
              <span>{user?.name}</span>
              <span className="text-xs text-muted-foreground font-normal">
                {user?.email}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate('settings')}>
            <User className="w-4 h-4 ml-2" />
            {t('common.profile')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate('change-password')}>
            <Lock className="w-4 h-4 ml-2" />
            {t('pages.changePassword')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="text-red-600"
          >
            <LogOut className="w-4 h-4 ml-2" />
            {t('common.logout')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Global Search Dialog */}
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />

      {/* Mobile Slide-Down Panel - search, clinic selector, theme, language */}
      <AnimatePresence>
        {mobilePanelOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="absolute top-16 left-0 right-0 bg-white dark:bg-gray-900 border-b shadow-lg z-20 overflow-hidden md:hidden"
          >
            <div className="p-3 space-y-3">
              {/* Mobile Search */}
              <button
                type="button"
                onClick={() => { setSearchOpen(true); setMobilePanelOpen(false) }}
                className="w-full flex items-center gap-2 h-11 px-3 rounded-lg border border-input bg-background hover:bg-accent transition-colors text-sm text-muted-foreground cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span className="flex-1 text-right">{language === 'ar' ? 'بحث في المرضى، المواعيد...' : 'Search patients, appointments...'}</span>
              </button>

              {/* Mobile Clinic Selector */}
              {(user?.role === 'DOCTOR' || user?.role === 'SUPER_ADMIN') && clinics && clinics.length > 0 && (
                <Select
                  value={currentClinicId || ''}
                  onValueChange={(v) => { handleClinicChange(v); setMobilePanelOpen(false) }}
                >
                  <SelectTrigger className="w-full h-11">
                    <Building2 className="w-4 h-4 text-emerald-600 ml-1 shrink-0" />
                    <SelectValue placeholder={t('common.chooseClinic')} />
                  </SelectTrigger>
                  <SelectContent>
                    {clinics.map((clinic) => (
                      <SelectItem key={clinic.id} value={clinic.id}>
                        {clinic.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Mobile Theme + Language row */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="flex-1 h-11 gap-2 justify-center"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                >
                  <Sun className="w-4 h-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                  <span className="text-sm">{theme === 'dark' ? (language === 'ar' ? 'الوضع الفاتح' : 'Light Mode') : (language === 'ar' ? 'الوضع الداكن' : 'Dark Mode')}</span>
                </Button>
                <div className="flex-1">
                  <LanguageToggle />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
