'use client'

import { useState } from 'react'
import { useNavigationStore, type Page } from '@/stores/navigation-store'
import { useAuthStore } from '@/stores/auth-store'
import { usePermissions } from '@/hooks/use-permissions'
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CreditCard,
  MoreHorizontal,
  Building2,
  Stethoscope,
  UserCog,
  Shield,
  Clock,
  DollarSign,
  Receipt,
  Wallet,
  Package,
  BarChart3,
  Bell,
  ScrollText,
  Settings,
  Lock,
} from 'lucide-react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

const mainNavItems: { page: Page; icon: React.ElementType; labelKey: string }[] = [
  { page: 'dashboard', icon: LayoutDashboard, labelKey: 'الرئيسية' },
  { page: 'patients', icon: Users, labelKey: 'المرضى' },
  { page: 'appointments', icon: CalendarDays, labelKey: 'المواعيد' },
  { page: 'payments', icon: CreditCard, labelKey: 'المالية' },
]

const moreNavItems: { page: Page; icon: React.ElementType; labelKey: string; group: string }[] = [
  { page: 'clinics', icon: Building2, labelKey: 'العيادات', group: 'العيادة' },
  { page: 'services', icon: Stethoscope, labelKey: 'الخدمات', group: 'العيادة' },
  { page: 'employees', icon: UserCog, labelKey: 'الموظفون', group: 'الفريق' },
  { page: 'roles', icon: Shield, labelKey: 'الصلاحيات', group: 'الفريق' },
  { page: 'attendance', icon: Clock, labelKey: 'الحضور', group: 'الفريق' },
  { page: 'payroll', icon: DollarSign, labelKey: 'الرواتب', group: 'الفريق' },
  { page: 'expenses', icon: Receipt, labelKey: 'المصروفات', group: 'المالية' },
  { page: 'cashbox', icon: Wallet, labelKey: 'الخزنة', group: 'المالية' },
  { page: 'inventory', icon: Package, labelKey: 'المخزون', group: 'أخرى' },
  { page: 'reports', icon: BarChart3, labelKey: 'التقارير', group: 'أخرى' },
  { page: 'notifications', icon: Bell, labelKey: 'الإشعارات', group: 'أخرى' },
  { page: 'audit-logs', icon: ScrollText, labelKey: 'سجل النشاط', group: 'النظام' },
  { page: 'settings', icon: Settings, labelKey: 'الإعدادات', group: 'النظام' },
  { page: 'change-password', icon: Lock, labelKey: 'تغيير كلمة المرور', group: 'النظام' },
]

export function MobileNav() {
  const currentPage = useNavigationStore((s) => s.currentPage)
  const navigate = useNavigationStore((s) => s.navigate)
  const user = useAuthStore((s) => s.user)
  const { canAccessModule } = usePermissions()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const isItemVisible = (page: Page) => {
    if (user?.role === 'SUPER_ADMIN') return true
    if (page === 'doctors') return false
    if (page === 'users') return false
    if (user?.role === 'DOCTOR') {
      if (page === 'audit-logs') return false
    }
    return true
  }

  const isMoreActive = !mainNavItems.some(
    (item) => item.page === currentPage ||
      (item.page === 'payments' && ['finance', 'expenses', 'cashbox'].includes(currentPage))
  )

  const isActivePage = (page: Page) => {
    if (page === 'payments' && ['finance', 'expenses', 'cashbox'].includes(currentPage)) return true
    return currentPage === page
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg border-t border-gray-200 dark:border-gray-800 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16 px-2">
        {mainNavItems.map((item) => {
          const active = isActivePage(item.page)
          return (
            <button
              key={item.page}
              onClick={() => navigate(item.page)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-full transition-colors relative',
                active ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'
              )}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-emerald-500" />
              )}
              <item.icon className={cn('w-5 h-5', active && 'scale-110')} style={{ transition: 'transform 0.2s' }} />
              <span className={cn('text-[10px] font-medium', active && 'font-semibold')}>
                {item.labelKey}
              </span>
            </button>
          )
        })}

        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DrawerTrigger asChild>
            <button
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-full transition-colors relative',
                isMoreActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'
              )}
            >
              {isMoreActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-emerald-500" />
              )}
              <MoreHorizontal className="w-5 h-5" />
              <span className={cn('text-[10px] font-medium', isMoreActive && 'font-semibold')}>
                المزيد
              </span>
            </button>
          </DrawerTrigger>
          <DrawerContent className="h-[70vh] rounded-t-2xl" dir="rtl">
            <DrawerHeader className="pb-3">
              <DrawerTitle className="text-right text-base">المزيد من الخيارات</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-auto custom-scrollbar max-h-[calc(70vh-80px)] px-4 pb-6">
              {(() => {
                const visibleItems = moreNavItems.filter(item => isItemVisible(item.page))
                const groups = [...new Set(visibleItems.map(item => item.group))]
                return groups.map((group) => (
                  <div key={group} className="mb-4">
                    <p className="text-xs font-medium text-muted-foreground mb-2 px-1">{group}</p>
                    <div className="grid grid-cols-4 gap-2">
                      {visibleItems.filter(item => item.group === group).map((item) => {
                        const active = currentPage === item.page
                        return (
                          <button
                            key={item.page}
                            onClick={() => {
                              navigate(item.page)
                              setDrawerOpen(false)
                            }}
                            className={cn(
                              'flex flex-col items-center gap-1.5 p-3 rounded-xl transition-colors min-h-[72px]',
                              active
                                ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                            )}
                          >
                            <item.icon className="w-5 h-5" />
                            <span className="text-[11px] font-medium text-center leading-tight">{item.labelKey}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))
              })()}
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </nav>
  )
}
