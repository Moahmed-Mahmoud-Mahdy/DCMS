'use client'

import { useNavigationStore, type Page } from '@/stores/navigation-store'
import { useAuthStore } from '@/stores/auth-store'
import { usePermissions } from '@/hooks/use-permissions'
import { useLogout } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Bell,
  Building2,
  Users,
  CalendarDays,
  Stethoscope,
  UserCog,
  Shield,
  Clock,
  DollarSign,
  CreditCard,
  Receipt,
  Wallet,
  Package,
  BarChart3,
  ScrollText,
  Settings,
  LogOut,
  ChevronRight,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

interface NavItem {
  label: string
  page: Page
  icon: React.ElementType
  module?: string
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    title: 'عام',
    items: [
      { label: 'لوحة التحكم', page: 'dashboard', icon: LayoutDashboard },
      { label: 'الإشعارات', page: 'notifications', icon: Bell },
    ],
  },
  {
    title: 'العيادة',
    items: [
      { label: 'العيادات', page: 'clinics', icon: Building2, module: 'clinics' },
      { label: 'المرضى', page: 'patients', icon: Users, module: 'patients' },
      { label: 'المواعيد', page: 'appointments', icon: CalendarDays, module: 'appointments' },
      { label: 'الخدمات', page: 'services', icon: Stethoscope, module: 'services' },
    ],
  },
  {
    title: 'الموظفين',
    items: [
      { label: 'الموظفين', page: 'employees', icon: UserCog, module: 'employees' },
      { label: 'الأدوار والصلاحيات', page: 'roles', icon: Shield },
      { label: 'الحضور', page: 'attendance', icon: Clock },
      { label: 'الرواتب', page: 'payroll', icon: DollarSign },
    ],
  },
  {
    title: 'المالية',
    items: [
      { label: 'المدفوعات', page: 'payments', icon: CreditCard, module: 'finance' },
      { label: 'المصروفات', page: 'expenses', icon: Receipt, module: 'finance' },
      { label: 'الخزنة', page: 'cashbox', icon: Wallet, module: 'finance' },
    ],
  },
  {
    title: 'المخزون',
    items: [
      { label: 'المخزون', page: 'inventory', icon: Package, module: 'inventory' },
    ],
  },
  {
    title: 'التقارير',
    items: [
      { label: 'التقارير', page: 'reports', icon: BarChart3, module: 'reports' },
    ],
  },
  {
    title: 'النظام',
    items: [
      { label: 'إدارة الأطباء', page: 'doctors', icon: Stethoscope },
      { label: 'سجل النشاطات', page: 'audit-logs', icon: ScrollText },
      { label: 'الإعدادات', page: 'settings', icon: Settings, module: 'settings' },
    ],
  },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const currentPage = useNavigationStore((s) => s.currentPage)
  const navigate = useNavigationStore((s) => s.navigate)
  const user = useAuthStore((s) => s.user)
  const { canAccessModule } = usePermissions()
  const logoutMutation = useLogout()

  const roleLabel = user?.role === 'SUPER_ADMIN' ? 'مدير النظام' : user?.role === 'DOCTOR' ? 'طبيب' : 'موظف'

  const isItemVisible = (item: NavItem) => {
    if (user?.role === 'SUPER_ADMIN') return true
    // Doctors management is SUPER_ADMIN only
    if (item.page === 'doctors') return false
    if (user?.role === 'DOCTOR') {
      // Doctors see everything except system-level items
      if (item.page === 'audit-logs') return false
      return true
    }
    // Employees - check permissions
    if (!item.module) return true
    return canAccessModule(item.module)
  }

  const handleNav = (page: Page) => {
    navigate(page)
    onClose()
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed right-0 top-0 z-50 h-full w-72 bg-gradient-to-b from-emerald-900 to-emerald-950 dark:from-gray-900 dark:to-gray-950 text-white transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto flex flex-col shadow-lg',
          isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-6 border-b border-emerald-800 dark:border-gray-700">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 dark:bg-emerald-600 flex items-center justify-center animate-[breathe_3s_ease-in-out_infinite]">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">DCMS</h1>
            <p className="text-emerald-300 dark:text-emerald-400 text-xs">إدارة عيادات الأسنان</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="mr-auto lg:hidden text-emerald-300 hover:text-white hover:bg-emerald-800"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-4">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(isItemVisible)
            if (visibleItems.length === 0) return null
            return (
              <div key={group.title} className="mb-2">
                <p className="px-6 text-xs font-medium text-emerald-400 mb-2">
                  {group.title}
                </p>
                <div className="space-y-1 px-3">
                  {visibleItems.map((item) => {
                    const isActive = currentPage === item.page
                    return (
                      <button
                        key={item.page}
                        onClick={() => handleNav(item.page)}
                        className={cn(
                          'w-full relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 hover:mr-1',
                          isActive
                            ? 'bg-emerald-500/25 text-white font-semibold shadow-sm shadow-emerald-500/10'
                            : 'text-emerald-200 hover:bg-emerald-800/50 hover:text-white'
                        )}
                      >
                        {isActive && (
                          <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-l-full bg-emerald-400" />
                        )}
                        <item.icon className={cn(
                          'w-5 h-5 shrink-0 transition-transform duration-200',
                          isActive && 'scale-110'
                        )} />
                        <span>{item.label}</span>
                        {isActive && (
                          <ChevronRight className="w-4 h-4 mr-auto rotate-180 text-emerald-300" />
                        )}
                      </button>
                    )
                  })}
                </div>
                <div className="mx-4 my-2 h-px bg-emerald-800/40 dark:bg-gray-700/40" />
              </div>
            )
          })}
        </ScrollArea>

        {/* Version */}
        <div className="px-6 py-2 text-center">
          <p className="text-[10px] text-emerald-500/60">الإصدار 1.0.0</p>
        </div>

        {/* User info & Logout */}
        <div className="border-t border-emerald-800 dark:border-gray-700 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-emerald-600 dark:bg-emerald-700 flex items-center justify-center text-sm font-bold">
              {user?.name?.charAt(0) || 'م'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name || 'مستخدم'}</p>
              <p className="text-xs text-emerald-400">{roleLabel}</p>
            </div>
          </div>
          <Separator className="bg-emerald-800 mb-3" />
          <Button
            variant="ghost"
            className="w-full justify-start text-emerald-300 hover:text-white hover:bg-emerald-800 gap-2"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </Button>
        </div>
      </aside>
    </>
  )
}
