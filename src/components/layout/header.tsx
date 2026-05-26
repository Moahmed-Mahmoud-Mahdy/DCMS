'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigationStore, type Page } from '@/stores/navigation-store'
import { useAuthStore } from '@/stores/auth-store'
import { useLogout } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'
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
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'مدير النظام'
      : user?.role === 'DOCTOR'
        ? 'طبيب'
        : 'موظف'

  // Fetch clinics for doctor users
  const { data: clinics } = useQuery({
    queryKey: ['header-clinics', user?.id],
    queryFn: async () => {
      const res = await fetch('/api/clinics', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<Array<{ id: string; name: string }>>
    },
    enabled: !!token && user?.role === 'DOCTOR',
  })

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

  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b px-4 lg:px-6 h-16 flex items-center gap-4">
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

      {/* Clinic Selector - for DOCTOR users with multiple clinics */}
      {user?.role === 'DOCTOR' && clinics && clinics.length > 1 && (
        <DropdownMenu dir="rtl">
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="hidden sm:flex items-center gap-2 h-9">
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span className="max-w-[140px] truncate text-sm">
                {clinics.find((c) => c.id === currentClinicId)?.name || 'اختر عيادة'}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>العيادات</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {clinics.map((clinic) => (
              <DropdownMenuItem
                key={clinic.id}
                onClick={() => handleClinicChange(clinic.id)}
                className={cn(
                  'flex items-center justify-between',
                  clinic.id === currentClinicId && 'font-semibold'
                )}
              >
                <span>{clinic.name}</span>
                {clinic.id === currentClinicId && (
                  <Check className="w-4 h-4 text-emerald-600" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Search */}
      <div className="hidden md:flex relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="بحث..."
          className="w-64 pr-9 h-9"
        />
      </div>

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
        <Bell className="w-5 h-5" />
        {notifCount && notifCount > 0 ? (
          <Badge className="absolute -top-1 -left-1 h-5 min-w-[20px] rounded-full p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-0">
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
