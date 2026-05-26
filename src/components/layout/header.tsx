'use client'

import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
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
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { useTheme } from 'next-themes'

const pageTitles: Record<Page, string> = {
  dashboard: 'لوحة التحكم',
  clinics: 'العيادات',
  'clinic-detail': 'تفاصيل العيادة',
  employees: 'الموظفين',
  roles: 'الأدوار والصلاحيات',
  patients: 'المرضى',
  'patient-detail': 'تفاصيل المريض',
  appointments: 'المواعيد',
  services: 'الخدمات',
  finance: 'المالية',
  payments: 'المدفوعات',
  expenses: 'المصروفات',
  cashbox: 'الخزنة',
  inventory: 'المخزون',
  attendance: 'الحضور',
  payroll: 'الرواتب',
  reports: 'التقارير',
  notifications: 'الإشعارات',
  'audit-logs': 'سجل النشاطات',
  settings: 'الإعدادات',
  'change-password': 'تغيير كلمة المرور',
  doctors: 'إدارة الأطباء',
}

interface HeaderProps {
  onMenuToggle: () => void
}

export function Header({ onMenuToggle }: HeaderProps) {
  const { currentPage, navigate } = useNavigationStore()
  const { user, token, currentClinicId, setCurrentClinic } = useAuthStore()
  const logoutMutation = useLogout()
  const queryClient = useQueryClient()
  const { theme, setTheme } = useTheme()
  const [scrolled, setScrolled] = useState(false)
  const { open: searchOpen, setOpen: setSearchOpen } = useGlobalSearchShortcut()

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'مدير النظام'
      : user?.role === 'DOCTOR'
        ? 'طبيب'
        : 'موظف'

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

  // Fetch unread notification count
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
    <header className={`sticky top-0 z-30 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b px-4 lg:px-6 h-16 flex items-center gap-4 transition-shadow duration-300 ${scrolled ? 'shadow-md' : ''}`}>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuToggle}
      >
        <Menu className="w-5 h-5" />
      </Button>

      {/* Breadcrumb */}
      <Breadcrumb className="hidden sm:flex">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate('dashboard')} className="cursor-pointer">
              الرئيسية
            </BreadcrumbLink>
          </BreadcrumbItem>
          {currentPage !== 'dashboard' && (
            <>
              <BreadcrumbSeparator>
                <ChevronLeft className="h-4 w-4" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage>{pageTitles[currentPage]}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      {/* Page title on mobile */}
      <h2 className="text-lg font-semibold lg:hidden">
        {pageTitles[currentPage]}
      </h2>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Clinic Selector - for DOCTOR and SUPER_ADMIN users */}
      {(user?.role === 'DOCTOR' || user?.role === 'SUPER_ADMIN') && clinics && clinics.length > 0 && (
        <Select
          value={currentClinicId || ''}
          onValueChange={handleClinicChange}
        >
          <SelectTrigger className="w-44 h-9">
            <Building2 className="w-4 h-4 text-emerald-600 ml-1" />
            <SelectValue placeholder="اختر عيادة" />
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

      {/* Search Trigger */}
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="hidden md:flex items-center gap-2 h-9 px-3 rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors text-sm text-muted-foreground w-64 cursor-pointer"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-right">بحث في المرضى، المواعيد...</span>
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          Ctrl+K
        </kbd>
      </button>

      {/* Mobile search trigger */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden h-9 w-9"
        onClick={() => setSearchOpen(true)}
      >
        <Search className="w-5 h-5" />
      </Button>

      {/* Global Search Dialog */}
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />

      {/* Theme Toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="h-9 w-9"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">تبديل المظهر</span>
      </Button>

      {/* Notifications */}
      <Button
        variant="ghost"
        size="icon"
        className="relative h-9 w-9"
        onClick={() => navigate('notifications')}
      >
        <Bell className={`w-5 h-5 ${notifCount && notifCount > 0 ? 'animate-[ring_0.6s_ease-in-out]' : ''}`} />
        {notifCount && notifCount > 0 ? (
          <Badge className="absolute -top-1 -left-1 h-5 min-w-[20px] rounded-full p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-0 animate-pulse">
            {notifCount > 9 ? '9+' : notifCount}
          </Badge>
        ) : null}
      </Button>

      {/* User dropdown */}
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex items-center gap-2 px-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-bold">
                {user?.name?.charAt(0) || 'م'}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-right">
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
            الملف الشخصي
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate('change-password')}>
            <Lock className="w-4 h-4 ml-2" />
            تغيير كلمة المرور
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="text-red-600"
          >
            <LogOut className="w-4 h-4 ml-2" />
            تسجيل الخروج
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
