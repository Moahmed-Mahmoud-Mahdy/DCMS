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
  Plus,
  CalendarDays,
  Filter,
  ChevronDown,
  LayoutList,
  CalendarIcon,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Building2,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday } from 'date-fns'
import { ar } from 'date-fns/locale'

const statusLabels: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'بانتظار التأكيد', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  CONFIRMED: { label: 'مؤكد', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  ARRIVED: { label: 'حضر', className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400' },
  IN_TREATMENT: { label: 'تحت العلاج', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  COMPLETED: { label: 'مكتمل', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  CANCELLED: { label: 'ملغي', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  NO_SHOW: { label: 'لم يحضر', className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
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
      setShowForm(false)
      setEditingAppointment(null)
      toast({ title: 'تم تحديث الموعد بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const appointments = data || []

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
                  <TableHead>المريض</TableHead>
                  <TableHead>الخدمة</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الوقت</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((apt: any) => {
                  const status = statusLabels[apt.status] || statusLabels.PENDING
                  return (
                    <TableRow key={apt.id}>
                      <TableCell className="font-medium">
                        {apt.patient?.name || apt.patientName || '-'}
                      </TableCell>
                      <TableCell>{apt.service?.name || apt.serviceName || '-'}</TableCell>
                      <TableCell>
                        {apt.date ? new Date(apt.date).toLocaleDateString('ar') : '-'}
                      </TableCell>
                      <TableCell dir="ltr" className="text-right">
                        {apt.startTime} - {apt.endTime}
                      </TableCell>
                      <TableCell>
                        <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${status.className}`}>
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingAppointment(apt)
                            setShowForm(true)
                          }}
                        >
                          تعديل
                        </Button>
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

function CalendarView({
  appointments,
  calendarMonth,
  onMonthChange,
  onEdit,
  onSelectDate,
}: {
  appointments: any[]
  calendarMonth: Date
  onMonthChange: (date: Date) => void
  onEdit: (apt: any) => void
  onSelectDate: (date: Date) => void
}) {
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
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day) => (
            <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for offset */}
          {Array.from({ length: rtlOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {/* Day cells */}
          {days.map((day) => {
            const dateKey = format(day, 'yyyy-MM-dd')
            const dayAppointments = appointmentsByDate.get(dateKey) || []
            const today = isToday(day)

            return (
              <button
                key={dateKey}
                onClick={() => onSelectDate(day)}
                className={`aspect-square rounded-lg p-1 text-right transition-all duration-200 hover:bg-accent relative ${
                  today ? 'bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-500' : ''
                }`}
              >
                <span className={`text-xs font-medium ${today ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                  {format(day, 'd')}
                </span>
                {dayAppointments.length > 0 && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                    {dayAppointments.slice(0, 3).map((apt, idx) => {
                      const status = statusLabels[apt.status] || statusLabels.PENDING
                      return (
                        <span
                          key={idx}
                          className={`w-1.5 h-1.5 rounded-full ${
                            apt.status === 'COMPLETED' ? 'bg-green-500' :
                            apt.status === 'CANCELLED' ? 'bg-red-500' :
                            apt.status === 'IN_TREATMENT' ? 'bg-purple-500' :
                            apt.status === 'CONFIRMED' ? 'bg-blue-500' :
                            'bg-yellow-500'
                          }`}
                        />
                      )
                    })}
                    {dayAppointments.length > 3 && (
                      <span className="text-[8px] text-muted-foreground">+{dayAppointments.length - 3}</span>
                    )}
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

        {/* Appointments for selected date below calendar */}
        {appointments.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-medium text-muted-foreground">مواعيد الشهر ({appointments.length})</p>
            <div className="max-h-48 overflow-y-auto space-y-1 custom-scrollbar">
              {appointments.slice(0, 10).map((apt) => {
                const status = statusLabels[apt.status] || statusLabels.PENDING
                return (
                  <button
                    key={apt.id}
                    onClick={() => onEdit(apt)}
                    className={`w-full text-right text-xs px-3 py-2 rounded-md ${status.className} cursor-pointer hover:opacity-80 transition-opacity`}
                  >
                    <span className="font-medium">{apt.patient?.name || apt.patientName}</span>
                    {' - '}
                    <span dir="ltr" className="inline-block">{apt.startTime}</span>
                    {' - '}
                    <span>{apt.service?.name || apt.serviceName}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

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

  const prevAppointment = useState(appointment)[0]
  if (appointment !== prevAppointment) {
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
    }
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.patientId) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>{appointment ? 'تعديل الموعد' : 'حجز موعد جديد'}</DialogTitle>
          <DialogDescription className="sr-only">
            {appointment ? 'نموذج تعديل بيانات الموعد' : 'نموذج حجز موعد جديد'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>المريض *</Label>
            <Select value={form.patientId} onValueChange={(v) => setForm({ ...form, patientId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="اختر المريض" />
              </SelectTrigger>
              <SelectContent>
                {(patients || []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} - {p.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>الخدمة</Label>
              <Select value={form.serviceId} onValueChange={(v) => setForm({ ...form, serviceId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الخدمة" />
                </SelectTrigger>
                <SelectContent>
                  {(services || []).map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الموظف المسؤول</Label>
              <Select value={form.employeeId} onValueChange={(v) => setForm({ ...form, employeeId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الموظف" />
                </SelectTrigger>
                <SelectContent>
                  {(employees || []).map((emp: any) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.user?.name || emp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>التاريخ</Label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              dir="ltr"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>وقت البدء</Label>
              <Input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>وقت الانتهاء</Label>
              <Input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                dir="ltr"
              />
            </div>
          </div>

          {appointment && (
            <div className="space-y-2">
              <Label>الحالة</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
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

          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : appointment ? 'تحديث' : 'حجز'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
