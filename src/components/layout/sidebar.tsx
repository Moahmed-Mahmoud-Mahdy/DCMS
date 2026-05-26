'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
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
  ChevronDown,
  X,
  Moon,
  Sun,
  Search,
  CalendarPlus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { useTheme } from 'next-themes'

interface NavItem {
  label: string
  page: Page
  icon: React.ElementType
  module?: string
  badge?: number
}

interface NavGroup {
  title: string
  items: NavItem[]
  defaultOpen?: boolean
}

const navGroups: NavGroup[] = [
  {
    title: 'عام',
    defaultOpen: true,
    items: [
      { label: 'لوحة التحكم', page: 'dashboard', icon: LayoutDashboard },
      { label: 'الإشعارات', page: 'notifications', icon: Bell },
      { label: 'حجز أونلاين', page: 'booking', icon: CalendarPlus },
    ],
  },
  {
    title: 'العيادة',
    defaultOpen: true,
    items: [
      { label: 'العيادات', page: 'clinics', icon: Building2, module: 'clinics' },
      { label: 'المرضى', page: 'patients', icon: Users, module: 'patients' },
      { label: 'المواعيد', page: 'appointments', icon: CalendarDays, module: 'appointments' },
      { label: 'الخدمات', page: 'services', icon: Stethoscope, module: 'services' },
    ],
  },
  {
    title: 'الموظفين',
    defaultOpen: false,
    items: [
      { label: 'الموظفين', page: 'employees', icon: UserCog, module: 'employees' },
      { label: 'الأدوار والصلاحيات', page: 'roles', icon: Shield },
      { label: 'الحضور', page: 'attendance', icon: Clock },
      { label: 'الرواتب', page: 'payroll', icon: DollarSign },
    ],
  },
  {
    title: 'المالية',
    defaultOpen: false,
    items: [
      { label: 'المدفوعات', page: 'payments', icon: CreditCard, module: 'finance' },
      { label: 'المصروفات', page: 'expenses', icon: Receipt, module: 'finance' },
      { label: 'الخزنة', page: 'cashbox', icon: Wallet, module: 'finance' },
    ],
  },
  {
    title: 'المخزون',
    defaultOpen: false,
    items: [
      { label: 'المخزون', page: 'inventory', icon: Package, module: 'inventory' },
    ],
  },
  {
    title: 'التقارير',
    defaultOpen: false,
    items: [
      { label: 'التقارير', page: 'reports', icon: BarChart3, module: 'reports' },
    ],
  },
  {
    title: 'النظام',
    defaultOpen: false,
    items: [
      { label: 'إدارة الأطباء', page: 'doctors', icon: Stethoscope },
      { label: 'إدارة المستخدمين', page: 'users', icon: Shield },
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
  const { theme, setTheme } = useTheme()
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set(navGroups.filter(g => !g.defaultOpen).map(g => g.title))
  )
  const sidebarRef = useRef<HTMLElement>(null)
  const touchStartX = useRef<number>(0)
  const touchCurrentX = useRef<number>(0)
  const [swipeOffset, setSwipeOffset] = useState(0)

  // Swipe-to-close gesture handler
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchCurrentX.current = e.touches[0].clientX
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const diff = e.touches[0].clientX - touchStartX.current
    // Only allow swiping to the right (closing in RTL)
    if (diff > 0) {
      touchCurrentX.current = e.touches[0].clientX
      setSwipeOffset(Math.min(diff, 288)) // Max sidebar width offset
    }
  }, [])

  const handleTouchEnd = useCallback(() => {
    const diff = touchCurrentX.current - touchStartX.current
    // If swiped more than 100px to the right, close sidebar
    if (diff > 100) {
      onClose()
    }
    setSwipeOffset(0)
  }, [onClose])

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const roleLabel = user?.role === 'SUPER_ADMIN' ? 'مدير النظام' : user?.role === 'DOCTOR' ? 'طبيب' : 'موظف'
  const roleColor = user?.role === 'SUPER_ADMIN' ? 'from-purple-500 to-purple-600' : user?.role === 'DOCTOR' ? 'from-emerald-500 to-emerald-600' : 'from-sky-500 to-sky-600'

  const isItemVisible = (item: NavItem) => {
    if (user?.role === 'SUPER_ADMIN') return true
    if (item.page === 'doctors') return false
    if (item.page === 'users') return false
    if (user?.role === 'DOCTOR') {
      if (item.page === 'audit-logs') return false
      return true
    }
    if (!item.module) return true
    return canAccessModule(item.module)
  }

  const handleNav = (page: Page) => {
    navigate(page)
    onClose()
  }

  const toggleGroup = (title: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev)
      if (next.has(title)) next.delete(title)
      else next.add(title)
      return next
    })
  }

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={cn(
          'fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300',
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
      />

      <aside
        ref={sidebarRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={cn(
          'fixed right-0 top-0 z-50 h-full w-72 bg-gradient-to-b from-emerald-900 to-emerald-950 dark:from-gray-900 dark:to-gray-950 text-white transition-all lg:translate-x-0 lg:static lg:z-auto flex flex-col shadow-xl',
          isOpen
            ? 'translate-x-0'
            : 'translate-x-full lg:translate-x-0',
          // Spring-like transition on mobile
          'max-lg:transition-[transform,opacity] max-lg:duration-300 max-lg:ease-[cubic-bezier(0.32,0.72,0,1)]'
        )}
        style={{
          transform: swipeOffset > 0 ? `translateX(${swipeOffset}px)` : undefined,
          transition: swipeOffset > 0 ? 'none' : undefined,
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-5 border-b border-emerald-800/60 dark:border-gray-700/60">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-[breathe_3s_ease-in-out_infinite]">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight">DCMS</h1>
            <p className="text-emerald-300/80 dark:text-emerald-400/80 text-[11px]">إدارة عيادات الأسنان</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="mr-auto lg:hidden text-emerald-300 hover:text-white hover:bg-emerald-800/50 h-8 w-8"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Quick search */}
        <div className="px-4 py-3 border-b border-emerald-800/40 dark:border-gray-700/40">
          <button
            onClick={() => {
              // Trigger global search via custom event
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
              onClose()
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-800/30 dark:bg-gray-800/40 text-emerald-300/70 text-sm hover:bg-emerald-800/50 transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>بحث...</span>
            <kbd className="mr-auto text-[10px] bg-emerald-700/40 dark:bg-gray-700/40 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
          </button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-2">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(isItemVisible)
            if (visibleItems.length === 0) return null
            const isCollapsed = collapsedGroups.has(group.title)
            return (
              <div key={group.title} className="mb-1">
                <button
                  onClick={() => toggleGroup(group.title)}
                  className="w-full flex items-center justify-between px-5 py-2 text-xs font-medium text-emerald-400/80 dark:text-emerald-500/80 hover:text-emerald-300 transition-colors"
                >
                  <span>{group.title}</span>
                  <ChevronDown className={cn(
                    'w-3 h-3 transition-transform duration-200',
                    isCollapsed && '-rotate-90'
                  )} />
                </button>
                {!isCollapsed && (
                  <div className="space-y-0.5 px-3 pb-1">
                    {visibleItems.map((item) => {
                      const isActive = currentPage === item.page
                      return (
                        <button
                          key={item.page}
                          onClick={() => handleNav(item.page)}
                          className={cn(
                            'w-full relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 group',
                            isActive
                              ? 'bg-emerald-500/20 text-white font-semibold'
                              : 'text-emerald-200/80 hover:bg-emerald-800/40 hover:text-white'
                          )}
                        >
                          {isActive && (
                            <span className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-l-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                          )}
                          <item.icon className={cn(
                            'w-[18px] h-[18px] shrink-0 transition-transform duration-200',
                            isActive ? 'scale-110 text-emerald-300' : 'text-emerald-300/60 group-hover:text-emerald-300'
                          )} />
                          <span className="truncate">{item.label}</span>
                          {item.badge ? (
                            <span className="mr-auto bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                              {item.badge > 9 ? '9+' : item.badge}
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </ScrollArea>

        {/* Version */}
        <div className="px-6 py-1.5 text-center">
          <p className="text-[10px] text-emerald-500/40">الإصدار 1.1.0</p>
        </div>

        {/* User info & Actions */}
        <div className="border-t border-emerald-800/60 dark:border-gray-700/60 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className={cn(
              'w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-sm font-bold shadow-md',
              roleColor
            )}>
              {user?.name?.charAt(0) || 'م'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name || 'مستخدم'}</p>
              <p className="text-[11px] text-emerald-400/80">{roleLabel}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-emerald-300/60 hover:text-white hover:bg-emerald-800/40"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
          <Separator className="bg-emerald-800/40 mb-3" />
          <Button
            variant="ghost"
            className="w-full justify-start text-red-300/80 hover:text-red-200 hover:bg-red-900/20 gap-2 text-sm"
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
