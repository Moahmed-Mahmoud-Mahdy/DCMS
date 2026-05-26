'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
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
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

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
  })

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
      toast({ title: 'تم تحديد الكل كمقروء' })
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

  return (
    <div className="space-y-6" dir="rtl">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <BellRing className="w-6 h-6 text-emerald-600" />
          الإشعارات
        </h2>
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
          {/* ── Loading ─────────────────────────────────────────────── */}
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : !filteredNotifications || filteredNotifications.length === 0 ? (
            /* ── Empty State ──────────────────────────────────────── */
            <Card className="border-dashed">
              <CardContent className="py-16 text-center">
                <div className="animate-bounce">
                  <Bell className="w-16 h-16 mx-auto text-muted-foreground/30" />
                </div>
                <p className="mt-4 text-lg font-medium text-muted-foreground">لا توجد إشعارات</p>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  {activeTab !== 'all' ? 'لا توجد إشعارات من هذا النوع' : 'ستظهر الإشعارات هنا عند وصولها'}
                </p>
              </CardContent>
            </Card>
          ) : (
            /* ── Notification List ────────────────────────────────── */
            <div className="space-y-3 max-h-[calc(100vh-28rem)] overflow-y-auto custom-scrollbar">
              {filteredNotifications.map((notif: any, index: number) => {
                const colors = typeColorMap[notif.type] || typeColorMap.SYSTEM
                const IconComp = typeIconMap[notif.type] || Settings
                return (
                  <Card
                    key={notif.id}
                    className={`
                      group relative overflow-hidden transition-all duration-200
                      hover:shadow-md hover:-translate-y-0.5
                      border-r-4 ${colors.bar}
                      ${!notif.isRead ? `${colors.bg} ${colors.border}` : ''}
                    `}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <CardContent className="p-4 flex items-start gap-3">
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
