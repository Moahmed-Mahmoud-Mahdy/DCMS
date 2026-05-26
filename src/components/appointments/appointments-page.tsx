'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Plus,
  CalendarDays,
  Filter,
  LayoutList,
  CalendarIcon,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Building2,
  Clock,
  CheckCircle,
  XCircle,
  MoreHorizontal,
  Edit3,
  Check,
  UserCheck,
  Stethoscope,
  Ban,
  UserX,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Search,
  DollarSign,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MessageCircle,
  Printer,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { ExportButton } from '@/components/ui/export-button'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday } from 'date-fns'
import { ar } from 'date-fns/locale'

const statusLabels: Record<string, { label: string; className: string; dotColor: string; rowBg: string }> = {
  PENDING: {
    label: 'بانتظار التأكيد',
    className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    dotColor: 'bg-yellow-500',
    rowBg: 'bg-yellow-50/40 dark:bg-yellow-900/10',
  },
  CONFIRMED: {
    label: 'مؤكد',
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    dotColor: 'bg-blue-500',
    rowBg: 'bg-blue-50/40 dark:bg-blue-900/10',
  },
  ARRIVED: {
    label: 'حضر',
    className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
    dotColor: 'bg-cyan-500',
    rowBg: 'bg-cyan-50/40 dark:bg-cyan-900/10',
  },
  IN_TREATMENT: {
    label: 'تحت العلاج',
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    dotColor: 'bg-purple-500',
    rowBg: 'bg-purple-50/40 dark:bg-purple-900/10',
  },
  COMPLETED: {
    label: 'مكتمل',
    className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    dotColor: 'bg-green-500',
    rowBg: 'bg-green-50/40 dark:bg-green-900/10',
  },
  CANCELLED: {
    label: 'ملغي',
    className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    dotColor: 'bg-red-500',
    rowBg: 'bg-red-50/40 dark:bg-red-900/10',
  },
  NO_SHOW: {
    label: 'لم يحضر',
    className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
    dotColor: 'bg-gray-500',
    rowBg: 'bg-gray-50/40 dark:bg-gray-800/10',
  },
}

const statusActions: { status: string; label: string; icon: React.ElementType; className: string }[] = [
  { status: 'CONFIRMED', label: 'تأكيد', icon: Check, className: 'text-blue-600 focus:text-blue-700' },
  { status: 'ARRIVED', label: 'حضر', icon: UserCheck, className: 'text-cyan-600 focus:text-cyan-700' },
  { status: 'IN_TREATMENT', label: 'تحت العلاج', icon: Stethoscope, className: 'text-purple-600 focus:text-purple-700' },
  { status: 'COMPLETED', label: 'مكتمل', icon: CheckCircle, className: 'text-green-600 focus:text-green-700' },
  { status: 'CANCELLED', label: 'إلغاء', icon: Ban, className: 'text-red-600 focus:text-red-700' },
  { status: 'NO_SHOW', label: 'لم يحضر', icon: UserX, className: 'text-gray-600 focus:text-gray-700' },
]

// Helper: Format phone number for WhatsApp (Egyptian code +2)
function formatPhoneForWhatsApp(phone: string): string {
  if (!phone) return ''
  let cleaned = phone.replace(/[\s\-\(\)]/g, '')
  if (cleaned.startsWith('+')) return cleaned.substring(1) // Remove +
  if (cleaned.startsWith('00')) return cleaned.substring(2) // Remove 00
  if (cleaned.startsWith('0')) return '2' + cleaned.substring(1) // Replace leading 0 with 2
  if (!cleaned.startsWith('2')) return '2' + cleaned
  return cleaned
}

export function AppointmentsPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<any>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<Date | undefined>(new Date())
  const [view, setView] = useState<'table' | 'calendar'>('table')
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null)

  // Fetch clinic data for WhatsApp messages and print slips
  const { data: clinicData } = useQuery({
    queryKey: ['current-clinic', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/clinics?all=true`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      const clinics = await res.json() as any[]
      return clinics.find((c: any) => c.id === currentClinicId) || null
    },
    enabled: !!currentClinicId && !!token,
  })

  // For calendar view, we fetch all appointments for the month
  const { data: monthData } = useQuery({
    queryKey: ['appointments-month', currentClinicId, calendarMonth],
    queryFn: async () => {
      const start = startOfMonth(calendarMonth).toISOString().split('T')[0]
      const end = endOfMonth(calendarMonth).toISOString().split('T')[0]
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        startDate: start,
        endDate: end,
      })
      const res = await fetch(`/api/appointments?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId && view === 'calendar',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['appointments', currentClinicId, statusFilter, dateFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
      })
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (dateFilter) params.set('date', dateFilter.toISOString().split('T')[0])
      const res = await fetch(`/api/appointments?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load appointments')
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  // Fetch today's data for statistics
  const { data: todayData } = useQuery({
    queryKey: ['appointments-today', currentClinicId],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0]
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        date: today,
      })
      const res = await fetch(`/api/appointments?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (aptData: any) => {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...aptData, clinicId: currentClinicId }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء الموعد')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      queryClient.invalidateQueries({ queryKey: ['appointments-month'] })
      queryClient.invalidateQueries({ queryKey: ['appointments-today'] })
      setShowForm(false)
      setEditingAppointment(null)
      toast({ title: 'تم حجز الموعد بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data: aptData }: { id: string; data: any }) => {
      const res = await fetch(`/api/appointments/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(aptData),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الموعد')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      queryClient.invalidateQueries({ queryKey: ['appointments-month'] })
      queryClient.invalidateQueries({ queryKey: ['appointments-today'] })
      setShowForm(false)
      setEditingAppointment(null)
      toast({ title: 'تم تحديث الموعد بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const rawAppointments = data || []
  const todayAppointments = todayData || []

  // Apply sorting to table view appointments
  const appointments = useMemo(() => {
    if (!sortConfig) return rawAppointments
    const sorted = [...rawAppointments].sort((a: any, b: any) => {
      let valA: any
      let valB: any
      switch (sortConfig.key) {
        case 'patientName':
          valA = (a.patient?.name || a.patientName || '').toLowerCase()
          valB = (b.patient?.name || b.patientName || '').toLowerCase()
          break
        case 'date':
          valA = a.date ? new Date(a.date).getTime() : 0
          valB = b.date ? new Date(b.date).getTime() : 0
          break
        case 'startTime':
          valA = a.startTime || ''
          valB = b.startTime || ''
          break
        case 'status':
          valA = a.status || ''
          valB = b.status || ''
          break
        default:
          return 0
      }
      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [rawAppointments, sortConfig])

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return prev.direction === 'asc' ? { key, direction: 'desc' } : null
      }
      return { key, direction: 'asc' }
    })
  }

  // Compute statistics
  const stats = useMemo(() => {
    const today = todayAppointments
    return {
      total: today.length,
      pending: today.filter((a: any) => a.status === 'PENDING').length,
      completed: today.filter((a: any) => a.status === 'COMPLETED').length,
      cancelledNoShow: today.filter((a: any) => a.status === 'CANCELLED' || a.status === 'NO_SHOW').length,
    }
  }, [todayAppointments])

  // Compute filter period stats
  const filterStats = useMemo(() => {
    const total = appointments.length
    const breakdown: Record<string, number> = {}
    appointments.forEach((a: any) => {
      breakdown[a.status] = (breakdown[a.status] || 0) + 1
    })
    return { total, breakdown }
  }, [appointments])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">المواعيد</h2>
        <div className="flex items-center gap-3">
          <Tabs value={view} onValueChange={(v) => setView(v as any)}>
            <TabsList>
              <TabsTrigger value="table">
                <LayoutList className="w-4 h-4 ml-1" />
                جدول
              </TabsTrigger>
              <TabsTrigger value="calendar">
                <CalendarIcon className="w-4 h-4 ml-1" />
                تقويم
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <ExportButton
            data={appointments.map((a: any) => ({
              patientName: a.patient?.name || a.patientName || '-',
              serviceName: a.service?.name || a.serviceName || '-',
              date: a.date ? new Date(a.date).toLocaleDateString('ar') : '-',
              time: `${a.startTime || ''}-${a.endTime || ''}`,
              status: statusLabels[a.status]?.label || a.status,
            }))}
            filename={`المواعيد_${new Date().toISOString().split('T')[0]}`}
            columns={[
              { key: 'patientName', label: 'المريض' },
              { key: 'serviceName', label: 'الخدمة' },
              { key: 'date', label: 'التاريخ' },
              { key: 'time', label: 'الوقت' },
              { key: 'status', label: 'الحالة' },
            ]}
          />
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => {
              setEditingAppointment(null)
              setShowForm(true)
            }}
          >
            <Plus className="w-4 h-4 ml-1" />
            حجز موعد
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

      {/* Working Day Progress Bar */}
      <DayProgressBar />
        <StatCard
          title="مواعيد اليوم"
          value={stats.total}
          icon={CalendarDays}
          gradient="from-emerald-500 to-emerald-600"
        />
        <StatCard
          title="بانتظار التأكيد"
          value={stats.pending}
          icon={Clock}
          gradient="from-yellow-500 to-yellow-600"
        />
        <StatCard
          title="مكتمل اليوم"
          value={stats.completed}
          icon={CheckCircle}
          gradient="from-green-500 to-green-600"
        />
        <StatCard
          title="ملغي / لم يحضر"
          value={stats.cancelledNoShow}
          icon={XCircle}
          gradient="from-red-400 to-red-500"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <Filter className="w-4 h-4 ml-1" />
            <SelectValue placeholder="الحالة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الحالات</SelectItem>
            <SelectItem value="PENDING">بانتظار التأكيد</SelectItem>
            <SelectItem value="CONFIRMED">مؤكد</SelectItem>
            <SelectItem value="ARRIVED">حضر</SelectItem>
            <SelectItem value="IN_TREATMENT">تحت العلاج</SelectItem>
            <SelectItem value="COMPLETED">مكتمل</SelectItem>
            <SelectItem value="CANCELLED">ملغي</SelectItem>
            <SelectItem value="NO_SHOW">لم يحضر</SelectItem>
          </SelectContent>
        </Select>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="gap-2">
              <CalendarDays className="w-4 h-4" />
              {dateFilter ? dateFilter.toLocaleDateString('ar') : 'اختر التاريخ'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateFilter}
              onSelect={setDateFilter}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        {/* Today button */}
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => {
            setDateFilter(new Date())
            setCalendarMonth(new Date())
          }}
        >
          <CalendarCheck2 className="w-4 h-4" />
          اليوم
        </Button>
      </div>

      {/* Quick Filter Stats */}
      {appointments.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 px-1">
          <span className="text-sm text-muted-foreground">
            إجمالي المواعيد: <span className="font-bold text-foreground">{filterStats.total}</span>
          </span>
          <div className="h-4 w-px bg-border" />
          {Object.entries(filterStats.breakdown).map(([status, count]) => {
            const info = statusLabels[status]
            if (!info) return null
            return (
              <div key={status} className="flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${info.dotColor}`} />
                <span className="text-xs text-muted-foreground">{info.label}</span>
                <span className="text-xs font-bold">{count}</span>
              </div>
            )
          })}
        </div>
      )}

      {!currentClinicId ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">الرجاء اختيار عيادة من القائمة أعلاه</p>
            <p className="text-sm mt-1">يجب تحديد عيادة لعرض بيانات المواعيد</p>
          </CardContent>
        </Card>
      ) : isLoading && view === 'table' ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : view === 'calendar' ? (
        <CalendarView
          appointments={monthData || []}
          calendarMonth={calendarMonth}
          onMonthChange={setCalendarMonth}
          onEdit={(apt) => { setEditingAppointment(apt); setShowForm(true) }}
          onSelectDate={(date) => {
            setDateFilter(date)
            setView('table')
          }}
          onQuickStatus={(id, status) => {
            updateMutation.mutate({ id, data: { status } })
          }}
        />
      ) : appointments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>لا توجد مواعيد</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead
                    className="cursor-pointer select-none hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    onClick={() => handleSort('patientName')}
                  >
                    <span className={`inline-flex items-center gap-1 ${sortConfig?.key === 'patientName' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      المريض
                      {sortConfig?.key === 'patientName' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </span>
                  </TableHead>
                  <TableHead>الخدمة</TableHead>
                  <TableHead className="hidden md:table-cell">الطبيب</TableHead>
                  <TableHead
                    className="cursor-pointer select-none hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    onClick={() => handleSort('date')}
                  >
                    <span className={`inline-flex items-center gap-1 ${sortConfig?.key === 'date' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      التاريخ
                      {sortConfig?.key === 'date' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </span>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer select-none hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    onClick={() => handleSort('startTime')}
                  >
                    <span className={`inline-flex items-center gap-1 ${sortConfig?.key === 'startTime' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      الوقت
                      {sortConfig?.key === 'startTime' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </span>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer select-none hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    onClick={() => handleSort('status')}
                  >
                    <span className={`inline-flex items-center gap-1 ${sortConfig?.key === 'status' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      الحالة
                      {sortConfig?.key === 'status' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </span>
                  </TableHead>
                  <TableHead>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((apt: any, index: number) => {
                  const status = statusLabels[apt.status] || statusLabels.PENDING
                  return (
                    <TableRow
                      key={apt.id}
                      className={`transition-colors hover:bg-muted/60 ${status.rowBg} animate-row-in`}
                      style={{ '--row-index': index } as React.CSSProperties}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-xs font-bold shrink-0">
                            {(apt.patient?.name || apt.patientName || '?').charAt(0)}
                          </div>
                          <span className="font-medium truncate max-w-[140px]">
                            {apt.patient?.name || apt.patientName || '-'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm">{apt.service?.name || apt.serviceName || '-'}</span>
                          {apt.service?.duration && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />
                              {apt.service.duration} دقيقة
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm text-muted-foreground">
                          {apt.employee?.user?.name || apt.employee?.name || apt.employeeName || '-'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {apt.date ? new Date(apt.date).toLocaleDateString('ar') : '-'}
                        </span>
                      </TableCell>
                      <TableCell dir="ltr" className="text-right">
                        <span className="text-sm tabular-nums">
                          {apt.startTime} - {apt.endTime}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${status.className}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor}`} />
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20"
                            title="تذكير واتساب"
                            onClick={() => {
                              const patientName = apt.patient?.name || apt.patientName || ''
                              const patientPhone = apt.patient?.phone || ''
                              const clinicName = clinicData?.name || 'العيادة'
                              const dateStr = apt.date ? new Date(apt.date).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' }) : ''
                              const timeStr = `${formatTimeArabic(apt.startTime || '')} - ${formatTimeArabic(apt.endTime || '')}`
                              const message = `مرحباً ${patientName}، نذكرك بموعدك في عيادة ${clinicName} يوم ${dateStr} الساعة ${timeStr}. نرجو الحضور في الموعد المحدد.`
                              const phone = formatPhoneForWhatsApp(patientPhone)
                              if (phone) {
                                window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank')
                              } else {
                                toast({ title: 'خطأ', description: 'لا يوجد رقم هاتف للمريض', variant: 'destructive' })
                              }
                            }}
                          >
                            <MessageCircle className="w-4 h-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-48">
                            <DropdownMenuLabel className="text-xs text-muted-foreground">تغيير الحالة</DropdownMenuLabel>
                            {statusActions.map((action) => (
                              <DropdownMenuItem
                                key={action.status}
                                className={`gap-2 ${action.className} ${apt.status === action.status ? 'opacity-50 pointer-events-none' : ''}`}
                                onClick={() => {
                                  updateMutation.mutate({ id: apt.id, data: { status: action.status } })
                                }}
                                disabled={apt.status === action.status}
                              >
                                <action.icon className="w-4 h-4" />
                                {action.label}
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="gap-2 text-green-600 focus:text-green-700"
                              onClick={() => {
                                const patientName = apt.patient?.name || apt.patientName || ''
                                const patientPhone = apt.patient?.phone || ''
                                const clinicName = clinicData?.name || 'العيادة'
                                const dateStr = apt.date ? new Date(apt.date).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' }) : ''
                                const timeStr = `${formatTimeArabic(apt.startTime || '')} - ${formatTimeArabic(apt.endTime || '')}`
                                const message = `مرحباً ${patientName}، نذكرك بموعدك في عيادة ${clinicName} يوم ${dateStr} الساعة ${timeStr}. نرجو الحضور في الموعد المحدد.`
                                const phone = formatPhoneForWhatsApp(patientPhone)
                                if (phone) {
                                  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank')
                                } else {
                                  toast({ title: 'خطأ', description: 'لا يوجد رقم هاتف للمريض', variant: 'destructive' })
                                }
                              }}
                            >
                              <MessageCircle className="w-4 h-4" />
                              تذكير واتساب
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="gap-2"
                              onClick={() => {
                                const patientName = apt.patient?.name || apt.patientName || ''
                                const patientPhone = apt.patient?.phone || ''
                                const serviceName = apt.service?.name || apt.serviceName || '-'
                                const doctorName = apt.employee?.user?.name || apt.employee?.name || apt.employeeName || '-'
                                const clinicName = clinicData?.name || 'العيادة'
                                const clinicAddress = clinicData?.address || ''
                                const clinicPhone = clinicData?.phone || ''
                                const dateStr = apt.date ? new Date(apt.date).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'
                                const timeStr = `${formatTimeArabic(apt.startTime || '')} - ${formatTimeArabic(apt.endTime || '')}`
                                const notes = apt.notes || ''
                                const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>إيصال موعد</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Tajawal', sans-serif; direction: rtl; background: #f8fafc; color: #1e293b; padding: 20px; }
    .slip-container { max-width: 400px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .slip-header { background: linear-gradient(135deg, #059669, #0d9488); padding: 20px; text-align: center; color: white; }
    .slip-header .logo { width: 48px; height: 48px; border-radius: 50%; background: rgba(255,255,255,0.2); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 8px; font-size: 24px; }
    .slip-header h1 { font-size: 18px; font-weight: 800; }
    .slip-header .subtitle { font-size: 12px; opacity: 0.8; }
    .slip-title { background: #ecfdf5; padding: 10px 20px; text-align: center; border-bottom: 2px dashed #d1d5db; }
    .slip-title h2 { font-size: 15px; font-weight: 700; color: #059669; }
    .slip-body { padding: 20px; }
    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; }
    .info-row .label { font-size: 13px; color: #6b7280; }
    .info-row .value { font-size: 13px; font-weight: 600; color: #1e293b; }
    .divider { border: none; border-top: 1px dashed #d1d5db; margin: 10px 0; }
    .slip-footer { border-top: 2px dashed #d1d5db; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; }
    .slip-footer .thank-you { font-size: 14px; font-weight: 700; color: #059669; }
    .slip-footer .contact { font-size: 11px; color: #6b7280; margin-top: 4px; }
    .qr-placeholder { width: 56px; height: 56px; border: 2px solid #d1d5db; border-radius: 6px; display: flex; align-items: center; justify-content: center; color: #9ca3af; font-size: 10px; text-align: center; }
    .clinic-info { font-size: 11px; color: #9ca3af; text-align: center; margin-top: 16px; }
    @media print { body { background: white; padding: 0; } .slip-container { box-shadow: none; border-radius: 0; max-width: 100%; } }
  </style>
</head>
<body>
  <div class="slip-container">
    <div class="slip-header">
      <div class="logo">🦷</div>
      <h1>${clinicName}</h1>
      <div class="subtitle">إيصال موعد</div>
    </div>
    <div class="slip-title">
      <h2>تأكيد موعد</h2>
    </div>
    <div class="slip-body">
      <div class="info-row"><span class="label">المريض</span><span class="value">${patientName}</span></div>
      ${patientPhone ? `<div class="info-row"><span class="label">الهاتف</span><span class="value" dir="ltr">${patientPhone}</span></div>` : ''}
      <div class="info-row"><span class="label">الخدمة</span><span class="value">${serviceName}</span></div>
      <div class="info-row"><span class="label">الطبيب</span><span class="value">${doctorName}</span></div>
      <hr class="divider" />
      <div class="info-row"><span class="label">التاريخ</span><span class="value">${dateStr}</span></div>
      <div class="info-row"><span class="label">الوقت</span><span class="value">${timeStr}</span></div>
      ${notes ? `<hr class="divider" /><div class="info-row" style="align-items: flex-start;"><span class="label">ملاحظات</span><span class="value" style="max-width: 60%; text-align: left;">${notes}</span></div>` : ''}
    </div>
    <div class="slip-footer">
      <div>
        <div class="thank-you">شكراً لزيارتكم</div>
        ${clinicPhone ? `<div class="contact">${clinicPhone}</div>` : ''}
        ${clinicAddress ? `<div class="contact">${clinicAddress}</div>` : ''}
      </div>
      <div class="qr-placeholder">QR<br/>رمز</div>
    </div>
  </div>
  <div class="clinic-info">تم إنشاء هذا الإيصال إلكترونياً • ${new Date().toLocaleDateString('ar')}</div>
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`
                                const printWindow = window.open('', '_blank', 'width=450,height=600')
                                if (printWindow) {
                                  printWindow.document.write(html)
                                  printWindow.document.close()
                                }
                              }}
                            >
                              <Printer className="w-4 h-4" />
                              طباعة إيصال
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="gap-2"
                              onClick={() => {
                                setEditingAppointment(apt)
                                setShowForm(true)
                              }}
                            >
                              <Edit3 className="w-4 h-4" />
                              تعديل
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Appointment Form Dialog */}
      <AppointmentFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open)
          if (!open) setEditingAppointment(null)
        }}
        appointment={editingAppointment}
        onSubmit={(aptData) => {
          if (editingAppointment) {
            updateMutation.mutate({ id: editingAppointment.id, data: aptData })
          } else {
            createMutation.mutate(aptData)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}

function DayProgressBar() {
  // Clinic hours: 9:00 - 21:00
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()
  const clinicOpen = 9   // 9 AM
  const clinicClose = 21 // 9 PM
  const totalMinutes = (clinicClose - clinicOpen) * 60
  const elapsedMinutes = Math.max(0, Math.min(totalMinutes, (currentHour - clinicOpen) * 60 + currentMinute))
  const progress = Math.round((elapsedMinutes / totalMinutes) * 100)

  const isBeforeOpen = currentHour < clinicOpen
  const isAfterClose = currentHour >= clinicClose

  const formatHour = (h: number) => {
    const period = h >= 12 ? 'م' : 'ص'
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h
    return `${hour12} ${period}`
  }

  return (
    <div className="col-span-2 lg:col-span-4">
      <Card className="overflow-hidden border-0 shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>ساعات العمل</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground shrink-0">{formatHour(clinicOpen)}</span>
                <div className="flex-1 h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden relative">
                  {/* Emerald gradient fill for elapsed time */}
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 transition-all duration-1000 ease-out relative"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute inset-0 bg-white/20 animate-subtle-pulse" />
                  </div>
                  {/* Current time marker */}
                  {!isBeforeOpen && !isAfterClose && (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-emerald-600 shadow-sm"
                      style={{ right: `${100 - progress}%`, marginRight: '-6px' }}
                    />
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">{formatHour(clinicClose)}</span>
              </div>
            </div>
            <div className="text-xs shrink-0">
              {isBeforeOpen ? (
                <span className="text-amber-600 dark:text-amber-400">لم يبدأ بعد</span>
              ) : isAfterClose ? (
                <span className="text-gray-500">انتهى اليوم</span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">{progress}% من اليوم</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({
  title,
  value,
  icon: Icon,
  gradient,
}: {
  title: string
  value: number
  icon: React.ElementType
  gradient: string
}) {
  return (
    <Card className="overflow-hidden border-0 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5">
      <CardContent className="p-0">
        <div className={`bg-gradient-to-br ${gradient} p-4 text-white`}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/20">
              <Icon className="w-5 h-5 text-white" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-white/40" />
          </div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-white/80 mt-1">{title}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function CalendarView({
  appointments,
  calendarMonth,
  onMonthChange,
  onEdit,
  onSelectDate,
  onQuickStatus,
}: {
  appointments: any[]
  calendarMonth: Date
  onMonthChange: (date: Date) => void
  onEdit: (apt: any) => void
  onSelectDate: (date: Date) => void
  onQuickStatus: (id: string, status: string) => void
}) {
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  const monthStart = startOfMonth(calendarMonth)
  const monthEnd = endOfMonth(calendarMonth)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Group appointments by date
  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, any[]>()
    appointments.forEach((apt) => {
      const dateKey = apt.date ? new Date(apt.date).toISOString().split('T')[0] : ''
      if (!map.has(dateKey)) map.set(dateKey, [])
      map.get(dateKey)!.push(apt)
    })
    return map
  }, [appointments])

  // Get selected day appointments
  const selectedDayAppointments = useMemo(() => {
    if (!selectedDay) return []
    const dateKey = format(selectedDay, 'yyyy-MM-dd')
    return appointmentsByDate.get(dateKey) || []
  }, [selectedDay, appointmentsByDate])

  // Get day of week offsets for proper alignment
  const startDay = monthStart.getDay() // 0 = Sunday
  // For RTL, we need to adjust - Sunday = 6, Monday = 5, etc. since week starts on Saturday in Arabic
  const rtlOffset = (startDay + 1) % 7 // Saturday = 0 in RTL

  const weekDays = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']

  return (
    <Card className="shadow-sm">
      {/* Calendar Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <Button variant="ghost" size="icon" onClick={() => onMonthChange(addMonths(calendarMonth, 1))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
        <h3 className="text-lg font-semibold">
          {format(calendarMonth, 'MMMM yyyy', { locale: ar })}
        </h3>
        <Button variant="ghost" size="icon" onClick={() => onMonthChange(subMonths(calendarMonth, 1))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
      </div>

      <CardContent className="p-4">
        {/* Week day headers */}
        <div className="grid grid-cols-7 gap-1.5 mb-2">
          {weekDays.map((day) => (
            <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {/* Empty cells for offset */}
          {Array.from({ length: rtlOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-[1.2] rounded-lg" />
          ))}

          {/* Day cells */}
          {days.map((day) => {
            const dateKey = format(day, 'yyyy-MM-dd')
            const dayAppointments = appointmentsByDate.get(dateKey) || []
            const today = isToday(day)
            const isSelected = selectedDay && isSameDay(day, selectedDay)

            return (
              <button
                key={dateKey}
                onClick={() => setSelectedDay(day)}
                className={`aspect-[1.2] rounded-lg p-1.5 text-right transition-all duration-200 hover:bg-accent relative ${
                  today ? 'bg-emerald-50 dark:bg-emerald-900/20 ring-2 ring-emerald-500' :
                  isSelected ? 'bg-accent ring-1 ring-emerald-400' : ''
                }`}
              >
                <span className={`text-xs font-medium block mb-0.5 ${today ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                  {format(day, 'd')}
                </span>
                {dayAppointments.length > 0 && (
                  <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5">
                    <span className="inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold rounded-full bg-emerald-500 text-white">
                      {dayAppointments.length}
                    </span>
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t">
          <span className="text-xs text-muted-foreground">الحالة:</span>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500" /><span className="text-xs">بانتظار</span></div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /><span className="text-xs">مؤكد</span></div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" /><span className="text-xs">تحت العلاج</span></div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /><span className="text-xs">مكتمل</span></div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /><span className="text-xs">ملغي</span></div>
        </div>

        {/* Selected Day Mini-List */}
        {selectedDay && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold">
                مواعيد يوم {format(selectedDay, 'd MMMM', { locale: ar })}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-7"
                onClick={() => onSelectDate(selectedDay)}
              >
                عرض في الجدول
              </Button>
            </div>
            {selectedDayAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">لا توجد مواعيد في هذا اليوم</p>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-2 custom-scrollbar">
                {selectedDayAppointments.map((apt) => {
                  const status = statusLabels[apt.status] || statusLabels.PENDING
                  return (
                    <div
                      key={apt.id}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-colors hover:bg-accent ${status.rowBg}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-[10px] font-bold shrink-0">
                          {(apt.patient?.name || apt.patientName || '?').charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{apt.patient?.name || apt.patientName}</p>
                          <p className="text-xs text-muted-foreground">
                            {apt.service?.name || apt.serviceName}
                            <span dir="ltr" className="inline-block mr-1">{apt.startTime} - {apt.endTime}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full ${status.className}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor}`} />
                          {status.label}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => onEdit(apt)}
                        >
                          <Edit3 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ==========================================
// Helper: Convert 24h time to Arabic AM/PM
// ==========================================

function formatTimeArabic(time: string): string {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  if (isNaN(h) || isNaN(m)) return time
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h
  const period = h >= 12 ? 'م' : 'ص'
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`
}

// Generate time slots from 9:00 to 21:00 in 30-min intervals
function generateTimeSlots(): string[] {
  const slots: string[] = []
  for (let h = 9; h < 21; h++) {
    slots.push(`${h.toString().padStart(2, '0')}:00`)
    slots.push(`${h.toString().padStart(2, '0')}:30`)
  }
  return slots
}

const TIME_SLOTS = generateTimeSlots()

// ==========================================
// Wizard-Style Appointment Form Dialog
// ==========================================

function AppointmentFormDialog({
  open,
  onOpenChange,
  appointment,
  onSubmit,
  isPending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  appointment: any
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const { token, currentClinicId } = useAuthStore()
  const [step, setStep] = useState(1) // 1 = info, 2 = date/time
  const [patientSearch, setPatientSearch] = useState('')

  const [form, setForm] = useState({
    patientId: '',
    serviceId: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '09:30',
    employeeId: '',
    notes: '',
    status: 'PENDING',
  })

  const [prevAppointment, setPrevAppointment] = useState(appointment)
  const [prevOpen, setPrevOpen] = useState(open)
  if (appointment !== prevAppointment || (open && !prevOpen)) {
    setPrevAppointment(appointment)
    setPrevOpen(open)
    if (appointment) {
      setForm({
        patientId: appointment.patientId || '',
        serviceId: appointment.serviceId || '',
        date: appointment.date ? new Date(appointment.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        startTime: appointment.startTime || '09:00',
        endTime: appointment.endTime || '09:30',
        employeeId: appointment.employeeId || '',
        notes: appointment.notes || '',
        status: appointment.status || 'PENDING',
      })
      setStep(1)
    } else {
      setForm({
        patientId: '',
        serviceId: '',
        date: new Date().toISOString().split('T')[0],
        startTime: '09:00',
        endTime: '09:30',
        employeeId: '',
        notes: '',
        status: 'PENDING',
      })
      setStep(1)
    }
  }
  if (!open && prevOpen) {
    setPrevOpen(false)
  }

  const { data: patients } = useQuery({
    queryKey: ['patients-list', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/patients?clinicId=${currentClinicId}&limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const data = await res.json()
      return data.patients || data || []
    },
    enabled: !!currentClinicId,
  })

  const { data: services } = useQuery({
    queryKey: ['services-list', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/services?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const { data: employees } = useQuery({
    queryKey: ['employees-list', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/employees?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  // Fetch booked slots for the selected date
  const { data: dayAppointments } = useQuery({
    queryKey: ['appointments-day', currentClinicId, form.date],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        date: form.date,
      })
      const res = await fetch(`/api/appointments?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId && !!form.date && step === 2,
  })

  // Compute booked slots
  const bookedSlots = useMemo(() => {
    const booked = new Set<string>()
    ;(dayAppointments || []).forEach((apt: any) => {
      // Exclude current appointment being edited
      if (appointment && apt.id === appointment.id) return
      if (apt.startTime) booked.add(apt.startTime)
    })
    return booked
  }, [dayAppointments, appointment])

  // Find selected patient
  const selectedPatient = useMemo(() => {
    if (!form.patientId || !patients) return null
    return (patients as any[]).find((p: any) => p.id === form.patientId)
  }, [form.patientId, patients])

  // Find selected service
  const selectedService = useMemo(() => {
    if (!form.serviceId || !services) return null
    return (services as any[]).find((s: any) => s.id === form.serviceId)
  }, [form.serviceId, services])

  // Find selected employee
  const selectedEmployee = useMemo(() => {
    if (!form.employeeId || !employees) return null
    return (employees as any[]).find((e: any) => e.id === form.employeeId)
  }, [form.employeeId, employees])

  // Filter patients by search
  const filteredPatients = useMemo(() => {
    if (!patientSearch.trim()) return patients || []
    const q = patientSearch.trim().toLowerCase()
    return (patients || []).filter((p: any) =>
      p.name?.toLowerCase().includes(q) || p.phone?.includes(q)
    )
  }, [patients, patientSearch])

  // Auto-calculate endTime based on service duration
  const handleServiceSelect = (serviceId: string) => {
    setForm((prev) => {
      const svc = (services as any[])?.find((s: any) => s.id === serviceId)
      if (svc?.duration && prev.startTime) {
        const [h, m] = prev.startTime.split(':').map(Number)
        const totalMin = h * 60 + m + svc.duration
        const endH = Math.floor(totalMin / 60)
        const endM = totalMin % 60
        return {
          ...prev,
          serviceId,
          endTime: `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`,
        }
      }
      return { ...prev, serviceId }
    })
  }

  // Handle time slot click
  const handleSlotClick = (slotTime: string) => {
    if (bookedSlots.has(slotTime)) return
    const svc = selectedService
    let endTime = '09:30'
    if (svc?.duration) {
      const [h, m] = slotTime.split(':').map(Number)
      const totalMin = h * 60 + m + svc.duration
      const endH = Math.floor(totalMin / 60)
      const endM = totalMin % 60
      endTime = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`
    } else {
      // Default 30 min
      const [h, m] = slotTime.split(':').map(Number)
      const totalMin = h * 60 + m + 30
      const endH = Math.floor(totalMin / 60)
      const endM = totalMin % 60
      endTime = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`
    }
    setForm((prev) => ({ ...prev, startTime: slotTime, endTime }))
  }

  const canGoNext = form.patientId
  const canSubmit = form.patientId && form.date && form.startTime

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => {
      onOpenChange(o)
      if (!o) { setStep(1); setPatientSearch('') }
    }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar" dir="rtl">
        <DialogHeader>
          <DialogTitle>{appointment ? 'تعديل الموعد' : 'حجز موعد جديد'}</DialogTitle>
          <DialogDescription className="sr-only">
            {appointment ? 'نموذج تعديل بيانات الموعد' : 'نموذج حجز موعد جديد - خطوتين'}
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="flex items-center gap-3 mb-2">
          <div className="flex items-center gap-2 flex-1">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all duration-300 ${
              step >= 1 ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'
            }`}>
              {step > 1 ? <Check className="w-4 h-4" /> : '١'}
            </div>
            <span className={`text-xs font-medium ${step >= 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
              بيانات الموعد
            </span>
          </div>
          <div className={`h-0.5 flex-1 rounded ${step >= 2 ? 'bg-emerald-500' : 'bg-muted'}`} />
          <div className="flex items-center gap-2 flex-1">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all duration-300 ${
              step >= 2 ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'
            }`}>
              ٢
            </div>
            <span className={`text-xs font-medium ${step >= 2 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
              الوقت والتاريخ
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ====== STEP 1: Patient, Service, Doctor ====== */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Patient Selection with Search */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">المريض *</Label>
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث عن مريض بالاسم أو الهاتف..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                    className="pr-9 mb-2"
                  />
                </div>
                <Select value={form.patientId} onValueChange={(v) => { setForm({ ...form, patientId: v }); setPatientSearch('') }}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر المريض" />
                  </SelectTrigger>
                  <SelectContent className="max-h-52">
                    {filteredPatients.map((p: any) => (
                      <SelectItem key={p.id} value={p.id}>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[10px] font-bold">
                            {p.name?.charAt(0)}
                          </div>
                          <span>{p.name}</span>
                          <span className="text-muted-foreground text-xs">{p.phone}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Service Selection */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">الخدمة</Label>
                <Select value={form.serviceId} onValueChange={handleServiceSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الخدمة" />
                  </SelectTrigger>
                  <SelectContent className="max-h-52">
                    {(services || []).map((s: any) => (
                      <SelectItem key={s.id} value={s.id}>
                        <div className="flex items-center justify-between w-full gap-3">
                          <span>{s.name}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {s.duration ? `${s.duration} د` : ''} {s.price ? `${s.price} ج.م` : ''}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Service Preview Card */}
              {selectedService && (
                <div className="bg-gradient-to-l from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border border-emerald-200/50 dark:border-emerald-800/30 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center shrink-0">
                      <Stethoscope className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{selectedService.name}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        {selectedService.duration && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{selectedService.duration} دقيقة</span>
                          </div>
                        )}
                        {selectedService.price > 0 && (
                          <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>{selectedService.price.toLocaleString()} ج.م</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Employee/Doctor Selection */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">الطبيب / الموظف المسؤول</Label>
                <Select value={form.employeeId} onValueChange={(v) => setForm({ ...form, employeeId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الطبيب" />
                  </SelectTrigger>
                  <SelectContent>
                    {(employees || []).map((emp: any) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 flex items-center justify-center text-[10px] font-bold">
                            {(emp.user?.name || emp.name || '?').charAt(0)}
                          </div>
                          <span>{emp.user?.name || emp.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Edit mode: Status */}
              {appointment && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">الحالة</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING">بانتظار التأكيد</SelectItem>
                      <SelectItem value="CONFIRMED">مؤكد</SelectItem>
                      <SelectItem value="ARRIVED">حضر</SelectItem>
                      <SelectItem value="IN_TREATMENT">تحت العلاج</SelectItem>
                      <SelectItem value="COMPLETED">مكتمل</SelectItem>
                      <SelectItem value="CANCELLED">ملغي</SelectItem>
                      <SelectItem value="NO_SHOW">لم يحضر</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Preview Card between steps */}
              {form.patientId && (
                <div className="bg-muted/30 dark:bg-muted/20 rounded-lg p-3 border border-dashed">
                  <p className="text-xs text-muted-foreground mb-2 font-medium">ملخص الاختيار</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedPatient && (
                      <span className="inline-flex items-center gap-1 text-xs bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded-full">
                        <div className="w-4 h-4 rounded-full bg-emerald-200 dark:bg-emerald-800 flex items-center justify-center text-[8px] font-bold">
                          {selectedPatient.name?.charAt(0)}
                        </div>
                        {selectedPatient.name}
                      </span>
                    )}
                    {selectedService && (
                      <span className="inline-flex items-center gap-1 text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 px-2 py-1 rounded-full">
                        <Stethoscope className="w-3 h-3" />
                        {selectedService.name}
                      </span>
                    )}
                    {selectedEmployee && (
                      <span className="inline-flex items-center gap-1 text-xs bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400 px-2 py-1 rounded-full">
                        <UserCheck className="w-3 h-3" />
                        {selectedEmployee.user?.name || selectedEmployee.name}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ====== STEP 2: Date, Time Slots, Notes ====== */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Date Selection */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">التاريخ</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  dir="ltr"
                  className="w-full"
                />
              </div>

              {/* Time Slots Grid */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">وقت الموعد</Label>
                <div className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const isBooked = bookedSlots.has(slot)
                    const isSelected = form.startTime === slot
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => handleSlotClick(slot)}
                        className={`
                          relative py-2.5 px-2 rounded-lg text-sm font-medium transition-all duration-200
                          ${isBooked
                            ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed line-through'
                            : isSelected
                              ? 'bg-emerald-500 text-white shadow-md ring-2 ring-emerald-300 dark:ring-emerald-700 scale-[1.02]'
                              : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-200/50 dark:border-emerald-800/30'
                          }
                        `}
                      >
                        <span dir="ltr">{formatTimeArabic(slot)}</span>
                        {isBooked && (
                          <span className="absolute -top-1 -left-1 w-3.5 h-3.5 bg-red-400 rounded-full flex items-center justify-center">
                            <XCircle className="w-2.5 h-2.5 text-white" />
                          </span>
                        )}
                        {isSelected && (
                          <span className="absolute -top-1 -left-1 w-3.5 h-3.5 bg-emerald-600 rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/30" />
                    <span>متاح</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-500" />
                    <span>محدد</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-gray-100 dark:bg-gray-800 line-through" />
                    <span>محجوز</span>
                  </div>
                </div>
              </div>

              {/* Selected Time Display */}
              {form.startTime && (
                <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/30 rounded-lg p-3 flex items-center gap-3">
                  <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatTimeArabic(form.startTime)} - {formatTimeArabic(form.endTime)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(form.date).toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">ملاحظات</Label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  placeholder="أضف ملاحظات اختيارية..."
                />
              </div>
            </div>
          )}

          {/* Footer with step navigation */}
          <div className="flex items-center justify-between pt-2">
            {step === 1 ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  إلغاء
                </Button>
                <Button
                  type="button"
                  className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                  disabled={!canGoNext}
                  onClick={() => setStep(2)}
                >
                  التالي
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => setStep(1)}
                >
                  <ArrowRight className="w-4 h-4" />
                  السابق
                </Button>
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700"
                  disabled={!canSubmit || isPending}
                >
                  {isPending ? 'جاري الحفظ...' : appointment ? 'تحديث' : 'حجز الموعد'}
                </Button>
              </>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
