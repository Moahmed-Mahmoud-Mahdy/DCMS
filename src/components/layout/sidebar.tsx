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
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useTheme } from 'next-themes'
import { useLanguageStore } from '@/stores/language-store'

interface NavItem {
  labelKey: string
  page: Page
  icon: React.ElementType
  module?: string
  badge?: number
}

interface NavGroup {
  titleKey: string
  items: NavItem[]
  defaultOpen?: boolean
}

const navGroups: NavGroup[] = [
  {
    titleKey: 'sidebar.general',
    defaultOpen: true,
    items: [
      { labelKey: 'sidebar.dashboard', page: 'dashboard', icon: LayoutDashboard },
      { labelKey: 'sidebar.notifications', page: 'notifications', icon: Bell },
      { labelKey: 'sidebar.onlineBooking', page: 'booking', icon: CalendarPlus },
    ],
  },
  {
    titleKey: 'sidebar.clinic',
    defaultOpen: true,
    items: [
      { labelKey: 'sidebar.clinics', page: 'clinics', icon: Building2, module: 'clinics' },
      { labelKey: 'sidebar.patients', page: 'patients', icon: Users, module: 'patients' },
      { labelKey: 'sidebar.appointments', page: 'appointments', icon: CalendarDays, module: 'appointments' },
      { labelKey: 'sidebar.services', page: 'services', icon: Stethoscope, module: 'services' },
    ],
  },
  {
    titleKey: 'sidebar.employees',
    defaultOpen: false,
    items: [
      { labelKey: 'sidebar.employeesList', page: 'employees', icon: UserCog, module: 'employees' },
      { labelKey: 'sidebar.roles', page: 'roles', icon: Shield },
      { labelKey: 'sidebar.attendance', page: 'attendance', icon: Clock },
      { labelKey: 'sidebar.payroll', page: 'payroll', icon: DollarSign },
    ],
  },
  {
    titleKey: 'sidebar.finance',
    defaultOpen: false,
    items: [
      { labelKey: 'sidebar.payments', page: 'payments', icon: CreditCard, module: 'finance' },
      { labelKey: 'sidebar.expenses', page: 'expenses', icon: Receipt, module: 'finance' },
      { labelKey: 'sidebar.cashbox', page: 'cashbox', icon: Wallet, module: 'finance' },
    ],
  },
  {
    titleKey: 'sidebar.inventory',
    defaultOpen: false,
    items: [
      { labelKey: 'sidebar.inventoryList', page: 'inventory', icon: Package, module: 'inventory' },
    ],
  },
  {
    titleKey: 'sidebar.reports',
    defaultOpen: false,
    items: [
      { labelKey: 'sidebar.reportsList', page: 'reports', icon: BarChart3, module: 'reports' },
    ],
  },
  {
    titleKey: 'sidebar.system',
    defaultOpen: false,
    items: [
      { labelKey: 'sidebar.doctorManagement', page: 'doctors', icon: Stethoscope },
      { labelKey: 'sidebar.userManagement', page: 'users', icon: Shield },
      { labelKey: 'sidebar.auditLogs', page: 'audit-logs', icon: ScrollText },
      { labelKey: 'sidebar.settings', page: 'settings', icon: Settings, module: 'settings' },
    ],
  },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
  isCollapsed: boolean
  onToggleCollapse: () => void
}

export function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapse }: SidebarProps) {
  const currentPage = useNavigationStore((s) => s.currentPage)
  const navigate = useNavigationStore((s) => s.navigate)
  const user = useAuthStore((s) => s.user)
  const { canAccessModule } = usePermissions()
  const logoutMutation = useLogout()
  const { theme, setTheme } = useTheme()
  const { t, dir } = useLanguageStore()
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set(navGroups.filter(g => !g.defaultOpen).map(g => g.titleKey))
  )
  const sidebarRef = useRef<HTMLElement>(null)
  const touchStartX = useRef<number>(0)
  const touchCurrentX = useRef<number>(0)
  const [swipeOffset, setSwipeOffset] = useState(0)


  // When collapsed, treat all groups as expanded so items are always visible as icons
  const effectiveCollapsedGroups = isCollapsed ? new Set<string>() : collapsedGroups

  // Swipe-to-close gesture handler
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchCurrentX.current = e.touches[0].clientX
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const diff = e.touches[0].clientX - touchStartX.current
    if (diff > 0) {
      touchCurrentX.current = e.touches[0].clientX
      setSwipeOffset(Math.min(diff, 288))
    }
  }, [])

  const handleTouchEnd = useCallback(() => {
    const diff = touchCurrentX.current - touchStartX.current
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

  const roleLabel = user?.role === 'SUPER_ADMIN' ? t('roles.superAdmin') : user?.role === 'DOCTOR' ? t('roles.doctor') : t('roles.employee')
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

  const toggleGroup = (titleKey: string) => {
    if (isCollapsed) return // Don't toggle groups when collapsed
    setCollapsedGroups(prev => {
      const next = new Set(prev)
      if (next.has(titleKey)) next.delete(titleKey)
      else next.add(titleKey)
      return next
    })
  }

  return (
    <TooltipProvider delayDuration={0}>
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
          'fixed right-0 top-0 z-50 h-full bg-gradient-to-b from-emerald-900 to-emerald-950 dark:from-gray-900 dark:to-gray-950 text-white flex flex-col shadow-xl',
          // Desktop: transition width for collapse/expand
          'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          // Width based on collapsed state
          isCollapsed ? 'lg:w-[78px]' : 'lg:w-72',
          // Mobile behavior
          isOpen
            ? 'w-72 translate-x-0'
            : 'w-72 translate-x-full lg:translate-x-0',
          // Desktop always visible
          'lg:static lg:z-auto',
          // Visual separation when collapsed
          isCollapsed && 'lg:border-l lg:border-emerald-700/30 lg:dark:border-gray-700/40 lg:shadow-[-4px_0_16px_-4px] lg:shadow-emerald-950/30 lg:dark:shadow-black/30',
        )}
        style={{
          transform: swipeOffset > 0 ? `translateX(${swipeOffset}px)` : undefined,
          transition: swipeOffset > 0 ? 'none' : undefined,
        }}
      >
        {/* Logo */}
        <div className={cn(
          'flex items-center border-b border-emerald-800/60 dark:border-gray-700/60 transition-all duration-300',
          isCollapsed ? 'px-3 py-4 justify-center' : 'gap-3 p-5'
        )}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-[breathe_3s_ease-in-out_infinite] shrink-0">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden">
              <h1 className="font-bold text-lg leading-tight tracking-tight">DCMS</h1>
              <p className="text-emerald-300/80 dark:text-emerald-400/80 text-[11px] whitespace-nowrap">{t('sidebar.dentalClinicManagement')}</p>
            </div>
          )}
          {/* Mobile close button */}
          <Button
            variant="ghost"
            size="icon"
            className="mr-auto lg:hidden text-emerald-300 hover:text-white hover:bg-emerald-800/50 h-8 w-8"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Collapse toggle + Quick search row */}
        {!isCollapsed && (
          <div className="px-4 py-3 border-b border-emerald-800/40 dark:border-gray-700/40 space-y-2">
            {/* Quick search */}
            <button
              onClick={() => {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
                onClose()
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-800/30 dark:bg-gray-800/40 text-emerald-300/70 text-sm hover:bg-emerald-800/50 transition-colors"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>{t('sidebar.search')}</span>
              <kbd className="mr-auto text-[10px] bg-emerald-700/40 dark:bg-gray-700/40 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
            </button>
            {/* Collapse toggle */}
            <button
              onClick={onToggleCollapse}
              className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-emerald-400/60 text-xs hover:bg-emerald-800/30 hover:text-emerald-300 transition-colors"
            >
              <PanelLeftClose className="w-3.5 h-3.5 shrink-0" />
              <span>{dir === 'rtl' ? 'طي القائمة' : 'Collapse menu'}</span>
            </button>
          </div>
        )}

        {/* Collapsed mode: search + toggle icons */}
        {isCollapsed && (
          <div className="flex flex-col items-center gap-1 px-2 py-3 border-b border-emerald-800/40 dark:border-gray-700/40">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => {
                    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
                    onClose()
                  }}
                  className="w-10 h-10 rounded-lg bg-emerald-800/30 dark:bg-gray-800/40 text-emerald-300/70 hover:bg-emerald-600/20 hover:text-emerald-200 transition-colors flex items-center justify-center"
                >
                  <Search className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side={dir === 'rtl' ? 'left' : 'right'} sideOffset={8}>
                {t('sidebar.search')} (⌘K)
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onToggleCollapse}
                  className="w-10 h-10 rounded-lg text-emerald-400/60 hover:bg-emerald-600/20 hover:text-emerald-300 transition-colors flex items-center justify-center animate-[pulse-glow_2s_ease-in-out_infinite]"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side={dir === 'rtl' ? 'left' : 'right'} sideOffset={8}>
                {dir === 'rtl' ? 'توسيع القائمة' : 'Expand menu'}
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Navigation */}
        <ScrollArea className="flex-1 py-2">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(isItemVisible)
            if (visibleItems.length === 0) return null
            const isGroupCollapsed = effectiveCollapsedGroups.has(group.titleKey)
            return (
              <div key={group.titleKey} className="mb-1">
                {/* Group title */}
                {!isCollapsed ? (
                  <button
                    onClick={() => toggleGroup(group.titleKey)}
                    className="w-full flex items-center justify-between px-5 py-2 text-xs font-medium text-emerald-400/80 dark:text-emerald-500/80 hover:text-emerald-300 transition-colors"
                  >
                    <span>{t(group.titleKey)}</span>
                    <ChevronDown className={cn(
                      'w-3 h-3 transition-transform duration-200',
                      isGroupCollapsed && '-rotate-90'
                    )} />
                  </button>
                ) : (
                  // Collapsed: group separator
                  <div className="flex items-center justify-center py-2 px-3">
                    <div className="w-8 h-[2px] rounded-full bg-emerald-600/30 dark:bg-emerald-500/20" />
                  </div>
                )}

                {/* Items */}
                {(!isGroupCollapsed || isCollapsed) && (
                  <div className={cn(
                    'space-y-0.5 pb-1',
                    isCollapsed ? 'px-2' : 'px-3'
                  )}>
                    {visibleItems.map((item) => {
                      const isActive = currentPage === item.page
                      // Collapsed mode: render icon-only buttons with tooltips
                      if (isCollapsed) {
                        return (
                          <Tooltip key={item.page}>
                            <TooltipTrigger asChild>
                              <button
                                onClick={() => handleNav(item.page)}
                                className={cn(
                                  'w-full relative flex items-center justify-center p-2.5 rounded-lg text-sm transition-all duration-200 group',
                                  isActive
                                    ? 'bg-emerald-500/20 text-white font-semibold'
                                    : 'text-emerald-200/80 hover:bg-emerald-600/20 hover:text-white'
                                )}
                              >
                                {isActive && (
                                  <span className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-l-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                )}
                                <item.icon className={cn(
                                  'w-[20px] h-[20px] shrink-0 transition-transform duration-200',
                                  isActive ? 'scale-110 text-emerald-300' : 'text-emerald-300/60 group-hover:text-emerald-300'
                                )} />
                                {item.badge ? (
                                  <span className="absolute -top-0.5 -left-0.5 bg-red-500 text-white text-[8px] font-bold min-w-[14px] h-[14px] rounded-full flex items-center justify-center px-0.5">
                                    {item.badge > 9 ? '9+' : item.badge}
                                  </span>
                                ) : null}
                              </button>
                            </TooltipTrigger>
                            <TooltipContent side={dir === 'rtl' ? 'left' : 'right'} sideOffset={8}>
                              <div className="flex items-center gap-2">
                                {t(item.labelKey)}
                                {item.badge ? (
                                  <span className="bg-red-500 text-white text-[9px] font-bold min-w-[16px] h-[16px] rounded-full flex items-center justify-center px-0.5">
                                    {item.badge > 9 ? '9+' : item.badge}
                                  </span>
                                ) : null}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )
                      }

                      // Expanded mode: full nav items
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
                          <span className="truncate">{t(item.labelKey)}</span>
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
        {!isCollapsed && (
          <div className="px-6 py-1.5 text-center">
            <p className="text-[10px] text-emerald-500/40">{t('sidebar.version')}</p>
          </div>
        )}

        {/* User info & Actions */}
        <div className={cn(
          'border-t border-emerald-800/60 dark:border-gray-700/60 transition-all duration-300',
          isCollapsed ? 'p-2' : 'p-4'
        )}>
          {isCollapsed ? (
            // Collapsed: avatar + theme + logout icons
            <div className="flex flex-col items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className={cn(
                    'w-9 h-9 rounded-full bg-gradient-to-br flex items-center justify-center text-xs font-bold shadow-md cursor-default',
                    roleColor
                  )}>
                    {user?.name?.charAt(0) || (dir === 'rtl' ? 'م' : 'U')}
                  </div>
                </TooltipTrigger>
                <TooltipContent side={dir === 'rtl' ? 'left' : 'right'} sideOffset={8}>
                  <div className="text-center">
                    <p className="font-medium">{user?.name || (dir === 'rtl' ? 'مستخدم' : 'User')}</p>
                    <p className="text-xs text-muted-foreground">{roleLabel}</p>
                  </div>
                </TooltipContent>
              </Tooltip>
              <div className="flex flex-col gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-emerald-300/60 hover:text-white hover:bg-emerald-800/40"
                      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    >
                      {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side={dir === 'rtl' ? 'left' : 'right'} sideOffset={8}>
                    {theme === 'dark' ? (dir === 'rtl' ? 'الوضع الفاتح' : 'Light Mode') : (dir === 'rtl' ? 'الوضع الداكن' : 'Dark Mode')}
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-300/80 hover:text-red-200 hover:bg-red-900/20"
                      onClick={() => logoutMutation.mutate()}
                      disabled={logoutMutation.isPending}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side={dir === 'rtl' ? 'left' : 'right'} sideOffset={8}>
                    {t('sidebar.logout')}
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          ) : (
            // Expanded: full user info
            <div className="flex items-center gap-3 mb-3">
              <div className={cn(
                'w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-sm font-bold shadow-md',
                roleColor
              )}>
                {user?.name?.charAt(0) || (dir === 'rtl' ? 'م' : 'U')}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.name || (dir === 'rtl' ? 'مستخدم' : 'User')}</p>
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
          )}
          {!isCollapsed && (
            <>
              <Separator className="bg-emerald-800/40 mb-3" />
              <Button
                variant="ghost"
                className="w-full justify-start text-red-300/80 hover:text-red-200 hover:bg-red-900/20 gap-2 text-sm"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
              >
                <LogOut className="w-4 h-4" />
                <span>{t('sidebar.logout')}</span>
              </Button>
            </>
          )}
        </div>
      </aside>
    </TooltipProvider>
  )
}
