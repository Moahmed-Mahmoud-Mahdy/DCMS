'use client'

import { useState, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Bell,
  Check,
  CheckCheck,
  CalendarDays,
  Package,
  CreditCard,
  Settings,
  BellRing,
  Mail,
  MailOpen,
  Trash2,
  ListChecks,
  X,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { useNotificationSocket } from '@/hooks/use-notification-socket'

// ── Time-ago formatter (Arabic) ──────────────────────────────────────
function timeAgo(dateStr: string): string {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.max(0, now - then)

  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return 'منذ لحظات'
  if (minutes < 60) return `منذ ${minutes} ${minutes === 1 ? 'دقيقة' : minutes === 2 ? 'دقيقتين' : minutes <= 10 ? 'دقائق' : 'دقيقة'}`
  if (hours < 24) return `منذ ${hours} ${hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : hours <= 10 ? 'ساعات' : 'ساعة'}`
  if (days < 30) return `منذ ${days} ${days === 1 ? 'يوم' : days === 2 ? 'يومين' : days <= 10 ? 'أيام' : 'يوم'}`
  return new Date(dateStr).toLocaleDateString('ar-SA')
}

// ── Icon map (Lucide) ────────────────────────────────────────────────
const typeIconMap: Record<string, React.ElementType> = {
  APPOINTMENT: CalendarDays,
  INVENTORY: Package,
  PAYMENT: CreditCard,
  SYSTEM: Settings,
}

const typeColorMap: Record<string, { bg: string; text: string; border: string; bar: string }> = {
  APPOINTMENT: {
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-200 dark:border-sky-800',
    bar: 'border-r-sky-500',
  },
  INVENTORY: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800',
    bar: 'border-r-amber-500',
  },
  PAYMENT: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800',
    bar: 'border-r-emerald-500',
  },
  SYSTEM: {
    bg: 'bg-slate-50 dark:bg-slate-950/40',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-800',
    bar: 'border-r-slate-500',
  },
}

const typeLabelMap: Record<string, string> = {
  APPOINTMENT: 'مواعيد',
  INVENTORY: 'مخزون',
  PAYMENT: 'مدفوعات',
  SYSTEM: 'نظام',
}

// ── Stat Card ────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, colorClass }: {
  icon: React.ElementType; label: string; value: number; colorClass: string
}) {
  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClass}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-2xl font-bold leading-none">{value}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main Component ───────────────────────────────────────────────────
export function NotificationsPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('all')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [hasNewNotif, setHasNewNotif] = useState(false)
  const [prevCount, setPrevCount] = useState(0)

  // ── WebSocket for real-time notifications ────────────────────────
  useNotificationSocket()

  // ── Query with polling (every 30s) ────────────────────────────────
  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/notifications?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
    refetchInterval: 30000, // Poll every 30 seconds
  })

  // ── Detect new notifications ──────────────────────────────────────
  const currentCount = notifications?.length ?? 0
  useEffect(() => {
    if (prevCount > 0 && currentCount > prevCount) {
      const t1 = setTimeout(() => setHasNewNotif(true), 0)
      const t2 = setTimeout(() => setHasNewNotif(false), 5000)
      return () => { clearTimeout(t1); clearTimeout(t2) }
    }
    if (currentCount !== prevCount) {
      const t = setTimeout(() => setPrevCount(currentCount), 0)
      return () => clearTimeout(t)
    }
  }, [currentCount, prevCount])

  const dismissNewIndicator = () => setHasNewNotif(false)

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
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notification-count'] })
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ clinicId: currentClinicId }),
      })
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notification-count'] })
      toast({ title: 'تم تحديد الكل كمقروء' })
    },
  })

  // ── Bulk delete mutation ──────────────────────────────────────────
  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ids, clinicId: currentClinicId }),
      })
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notification-count'] })
      setSelectedIds(new Set())
      toast({ title: `تم حذف ${data.deleted} إشعار` })
    },
  })

  // ── Computed stats ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    const all = notifications || []
    const unread = all.filter((n: any) => !n.isRead).length
    const byType: Record<string, number> = {}
    for (const n of all) {
      byType[n.type] = (byType[n.type] || 0) + 1
    }
    return { total: all.length, unread, byType }
  }, [notifications])

  // ── Filtered list ──────────────────────────────────────────────────
  const filteredNotifications = useMemo(() => {
    const all = notifications || []
    switch (activeTab) {
      case 'unread':
        return all.filter((n: any) => !n.isRead)
      case 'APPOINTMENT':
        return all.filter((n: any) => n.type === 'APPOINTMENT')
      case 'INVENTORY':
        return all.filter((n: any) => n.type === 'INVENTORY')
      case 'PAYMENT':
        return all.filter((n: any) => n.type === 'PAYMENT')
      default:
        return all
    }
  }, [notifications, activeTab])

  // ── Selection helpers ──────────────────────────────────────────────
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAll = () => {
    const allIds = filteredNotifications.map((n: any) => n.id)
    setSelectedIds(new Set(allIds))
  }

  const clearSelection = () => {
    setSelectedIds(new Set())
  }

  const allSelected = filteredNotifications.length > 0 && filteredNotifications.every((n: any) => selectedIds.has(n.id))

  return (
    <div className="space-y-6" dir="rtl">
      {/* ── New Notifications Indicator ────────────────────────────── */}
      {hasNewNotif && (
        <div
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-full shadow-lg animate-bounce cursor-pointer"
          onClick={dismissNewIndicator}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-green-300 animate-pulse" />
          <span className="text-sm font-medium">إشعارات جديدة</span>
          <X className="w-3.5 h-3.5 mr-1 opacity-70" />
        </div>
      )}

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <BellRing className="w-6 h-6 text-emerald-600" />
          الإشعارات
          {/* Green dot indicator when new notifications detected */}
          {hasNewNotif && (
            <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
          )}
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => markAllReadMutation.mutate()}
            disabled={markAllReadMutation.isPending || stats.unread === 0}
            className="gap-2"
          >
            <CheckCheck className="w-4 h-4" />
            تحديد الكل كمقروء
          </Button>
        </div>
      </div>

      {/* ── Summary Stats ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          icon={Bell}
          label="إجمالي الإشعارات"
          value={stats.total}
          colorClass="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        />
        <StatCard
          icon={Mail}
          label="غير مقروء"
          value={stats.unread}
          colorClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
        />
        <StatCard
          icon={CalendarDays}
          label="مواعيد"
          value={stats.byType['APPOINTMENT'] || 0}
          colorClass="bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300"
        />
        <StatCard
          icon={Package}
          label="مخزون"
          value={stats.byType['INVENTORY'] || 0}
          colorClass="bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
        />
      </div>

      {/* ── Filter Tabs ────────────────────────────────────────────── */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="all" className="gap-1.5 text-xs">
            <Bell className="w-3.5 h-3.5" />
            الكل
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{stats.total}</Badge>
          </TabsTrigger>
          <TabsTrigger value="unread" className="gap-1.5 text-xs">
            <Mail className="w-3.5 h-3.5" />
            غير مقروء
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{stats.unread}</Badge>
          </TabsTrigger>
          <TabsTrigger value="APPOINTMENT" className="gap-1.5 text-xs">
            <CalendarDays className="w-3.5 h-3.5" />
            مواعيد
          </TabsTrigger>
          <TabsTrigger value="INVENTORY" className="gap-1.5 text-xs">
            <Package className="w-3.5 h-3.5" />
            مخزون
          </TabsTrigger>
          <TabsTrigger value="PAYMENT" className="gap-1.5 text-xs">
            <CreditCard className="w-3.5 h-3.5" />
            مدفوعات
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {/* ── Bulk Action Bar ──────────────────────────────────────── */}
          {filteredNotifications.length > 0 && (
            <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-muted/50 border">
              <Checkbox
                checked={allSelected}
                onCheckedChange={() => allSelected ? clearSelection() : selectAll()}
                className="border-emerald-400"
              />
              <span className="text-sm text-muted-foreground">
                {selectedIds.size > 0
                  ? `تم تحديد ${selectedIds.size} إشعار`
                  : 'تحديد الكل'
                }
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={selectAll}
                className="gap-1.5 text-xs h-8"
              >
                <ListChecks className="w-3.5 h-3.5" />
                تحديد الكل
              </Button>
              {selectedIds.size > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => bulkDeleteMutation.mutate(Array.from(selectedIds))}
                  disabled={bulkDeleteMutation.isPending}
                  className="gap-1.5 text-xs h-8"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  حذف المحدد ({selectedIds.size})
                </Button>
              )}
              {selectedIds.size > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSelection}
                  className="gap-1.5 text-xs h-8"
                >
                  <X className="w-3.5 h-3.5" />
                  إلغاء التحديد
                </Button>
              )}
            </div>
          )}

          {/* ── Loading ─────────────────────────────────────────────── */}
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : !filteredNotifications || filteredNotifications.length === 0 ? (
            /* ── Empty State ──────────────────────────────────────── */
            <Card className="border-dashed border-2">
              <CardContent className="py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/20 flex items-center justify-center mx-auto mb-4">
                  <Bell className="w-10 h-10 text-emerald-500 dark:text-emerald-400" />
                </div>
                <p className="mt-4 text-lg font-medium text-muted-foreground">لا توجد إشعارات</p>
                <p className="text-sm text-muted-foreground/70 mt-1 max-w-sm mx-auto">
                  {activeTab !== 'all' ? 'لا توجد إشعارات من هذا النوع حاليًا، جرب تبديل التبويب' : 'ستظهر الإشعارات هنا عند وصولها، مثل تذكيرات المواعيد وتنبيهات المخزون'}
                </p>
                {activeTab !== 'all' && (
                  <Button
                    variant="outline"
                    className="mt-4 gap-2"
                    onClick={() => setActiveTab('all')}
                  >
                    <Bell className="w-4 h-4" />
                    عرض جميع الإشعارات
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            /* ── Notification List ────────────────────────────────── */
            <div className="space-y-3 max-h-[calc(100vh-32rem)] overflow-y-auto custom-scrollbar">
              {filteredNotifications.map((notif: any, index: number) => {
                const colors = typeColorMap[notif.type] || typeColorMap.SYSTEM
                const IconComp = typeIconMap[notif.type] || Settings
                const isSelected = selectedIds.has(notif.id)
                return (
                  <Card
                    key={notif.id}
                    className={`
                      group relative overflow-hidden transition-all duration-200
                      hover:shadow-md hover:-translate-y-0.5
                      border-r-4 ${colors.bar}
                      ${!notif.isRead ? `${colors.bg} ${colors.border}` : ''}
                      ${isSelected ? 'ring-2 ring-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : ''}
                    `}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <CardContent className="p-4 flex items-start gap-3">
                      {/* Checkbox for bulk selection */}
                      <div className="flex items-center pt-1">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelect(notif.id)}
                          className="border-emerald-400"
                        />
                      </div>

                      {/* Icon */}
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${colors.bg} ${colors.text} transition-transform group-hover:scale-110`}>
                        <IconComp className="w-5 h-5" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h3 className={`font-medium text-sm ${!notif.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                              {notif.title}
                            </h3>
                            {!notif.isRead && (
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                            {timeAgo(notif.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{notif.message}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className={`text-[10px] px-1.5 ${colors.text} border-current/20`}>
                            {typeLabelMap[notif.type] || 'نظام'}
                          </Badge>
                        </div>
                      </div>

                      {/* Mark Read Button */}
                      {!notif.isRead && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-emerald-600"
                          onClick={() => markReadMutation.mutate(notif.id)}
                          title="تحديد كمقروء"
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      )}
                      {notif.isRead && (
                        <MailOpen className="w-4 h-4 shrink-0 text-muted-foreground/40" />
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
