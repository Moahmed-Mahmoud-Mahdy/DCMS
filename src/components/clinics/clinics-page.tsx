'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Plus, Building2, Phone, Mail, MapPin, Edit, Archive, ArchiveRestore, Eye, Users, Clock, CheckCircle, Archive as ArchiveIcon, Stethoscope, CalendarDays, Pencil } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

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
    <Card className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02]">
      <CardContent className="p-0">
        <div className={`bg-gradient-to-br ${gradient} p-4 text-white`}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/20">
              <Icon className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-white/80 mt-1">{title}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function formatWorkingHours(wh: string | object): string {
  if (!wh) return ''
  if (typeof wh === 'string') {
    try {
      const parsed = JSON.parse(wh)
      return formatWorkingHoursObj(parsed)
    } catch {
      return wh
    }
  }
  return formatWorkingHoursObj(wh)
}

function formatWorkingHoursObj(obj: Record<string, any>): string {
  const dayMap: Record<string, string> = {
    saturday: 'السبت', sunday: 'الأحد', monday: 'الاثنين',
    tuesday: 'الثلاثاء', wednesday: 'الأربعاء', thursday: 'الخميس', friday: 'الجمعة',
  }
  // Get today's day name in English
  const todayIndex = new Date().getDay()
  const dayKeys = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  const todayKey = dayKeys[todayIndex]

  // Try to show today's specific hours
  if (todayKey && obj[todayKey]) {
    const todayHours = obj[todayKey]
    const open = todayHours?.open || todayHours?.from || '09:00'
    const close = todayHours?.close || todayHours?.to || '17:00'
    return `${open} - ${close}`
  }

  try {
    const days = Object.entries(obj)
    if (days.length === 0) return ''
    const firstDay = days[0]
    const lastDay = days[days.length - 1]
    const firstOpen = (firstDay[1] as any)?.open || '09:00'
    const lastClose = (lastDay[1] as any)?.close || '17:00'
    const firstDayName = dayMap[firstDay[0]] || firstDay[0]
    const lastDayName = dayMap[lastDay[0]] || lastDay[0]
    return `${firstDayName} - ${lastDayName}: ${firstOpen} - ${lastClose}`
  } catch {
    return JSON.stringify(obj)
  }
}

export function ClinicsPage() {
  const { token, user, currentClinicId, setCurrentClinic } = useAuthStore()
  const navigate = useNavigationStore((s) => s.navigate)
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingClinic, setEditingClinic] = useState<any>(null)
  const [filter, setFilter] = useState<string>('all')

  const { data: clinics, isLoading } = useQuery({
    queryKey: ['clinics'],
    queryFn: async () => {
      const res = await fetch('/api/clinics', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load clinics')
      return res.json()
    },
  })

  // Fetch services for each clinic to show count
  const { data: allServices } = useQuery({
    queryKey: ['clinics-services'],
    queryFn: async () => {
      const res = await fetch(`/api/services?clinicId=${currentClinicId || (clinics || [])[0]?.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!token && (clinics || []).length > 0,
  })

  // Fetch today's appointments for current clinic
  const { data: todayAppointments } = useQuery({
    queryKey: ['clinics-today-appointments'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0]
      const res = await fetch(`/api/appointments?clinicId=${currentClinicId || (clinics || [])[0]?.id}&date=${today}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!token && (clinics || []).length > 0,
  })

  // Compute stats
  const stats = useMemo(() => {
    const all = clinics || []
    return {
      total: all.length,
      active: all.filter((c: any) => c.isActive).length,
      archived: all.filter((c: any) => !c.isActive).length,
      totalPatients: all.reduce((sum: number, c: any) => sum + (c._count?.patients ?? c.patients?.length ?? 0), 0),
    }
  }, [clinics])

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/clinics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء العيادة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics'] })
      setShowForm(false)
      setEditingClinic(null)
      toast({ title: 'تم إنشاء العيادة بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await fetch(`/api/clinics/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث العيادة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics'] })
      setShowForm(false)
      setEditingClinic(null)
      toast({ title: 'تم تحديث العيادة بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/clinics/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive }),
      })
      if (!res.ok) throw new Error('فشل تحديث الحالة')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinics'] })
      toast({ title: 'تم تحديث الحالة' })
    },
  })

  const filteredClinics = (clinics || []).filter((c: any) => {
    if (filter === 'active') return c.isActive
    if (filter === 'archived') return !c.isActive
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">العيادات</h2>
        <div className="flex items-center gap-3">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="active">نشطة</SelectItem>
              <SelectItem value="archived">مؤرشفة</SelectItem>
            </SelectContent>
          </Select>
          {(user?.role === 'SUPER_ADMIN' || user?.role === 'DOCTOR') && (
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={() => {
                setEditingClinic(null)
                setShowForm(true)
              }}
            >
              <Plus className="w-4 h-4 ml-1" />
              إضافة عيادة
            </Button>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي العيادات"
          value={stats.total}
          icon={Building2}
          gradient="from-emerald-500 to-emerald-600"
        />
        <StatCard
          title="العيادات النشطة"
          value={stats.active}
          icon={CheckCircle}
          gradient="from-teal-500 to-teal-600"
        />
        <StatCard
          title="العيادات المؤرشفة"
          value={stats.archived}
          icon={ArchiveIcon}
          gradient="from-gray-400 to-gray-500"
        />
        <StatCard
          title="إجمالي المرضى"
          value={stats.totalPatients}
          icon={Users}
          gradient="from-green-500 to-green-600"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : filteredClinics.length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
              <Building2 className="w-10 h-10 text-emerald-400" />
            </div>
            <h3 className="text-lg font-semibold mb-1">
              {filter !== 'all' ? 'لا توجد عيادات مطابقة' : 'لا توجد عيادات بعد'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
              {filter !== 'all'
                ? 'لا توجد عيادات تطابق الفلتر المحدد'
                : 'ابدأ بإضافة أول عيادة إلى النظام'}
            </p>
            {filter === 'all' && (user?.role === 'SUPER_ADMIN' || user?.role === 'DOCTOR') && (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => {
                  setEditingClinic(null)
                  setShowForm(true)
                }}
              >
                <Plus className="w-4 h-4 ml-1" />
                إضافة أول عيادة
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClinics.map((clinic: any, index: number) => {
            const isSelected = currentClinicId === clinic.id
            return (
              <Card
                key={clinic.id}
                className={`hover:shadow-lg transition-all duration-300 overflow-hidden animate-fade-in-up group ${
                  isSelected
                    ? 'ring-2 ring-emerald-500 border-emerald-300 dark:border-emerald-700 shadow-lg'
                    : 'hover:border-emerald-200 dark:hover:border-emerald-800'
                }`}
                style={{ animationDelay: `${index * 80}ms` }}
              >
                {/* Gradient Header Strip */}
                <div className={`h-2 ${clinic.isActive ? 'bg-gradient-to-l from-emerald-400 via-teal-500 to-emerald-600' : 'bg-gradient-to-l from-gray-300 via-gray-400 to-gray-500'}`} />
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                        clinic.isActive
                          ? 'bg-emerald-100 dark:bg-emerald-900/30'
                          : 'bg-gray-100 dark:bg-gray-800'
                      }`}>
                        <Building2 className={`w-5 h-5 ${clinic.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'}`} />
                      </div>
                      <div>
                        <h3 className="font-semibold">{clinic.name}</h3>
                        {clinic.nameEn && (
                          <p className="text-xs text-muted-foreground" dir="ltr">{clinic.nameEn}</p>
                        )}
                      </div>
                    </div>
                    {/* Status Indicator */}
                    <div className="flex items-center gap-1.5">
                      {clinic.isActive ? (
                        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20">
                          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">مفتوح</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800">
                          <div className="w-2 h-2 rounded-full bg-gray-400" />
                          <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">مغلق</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Performance Metrics Badges */}
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 gap-1 text-[10px] px-2 py-0.5">
                      <Users className="w-3 h-3" />
                      {clinic._count?.patients ?? clinic.patients?.length ?? 0} مريض
                    </Badge>
                    <Badge className="bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400 gap-1 text-[10px] px-2 py-0.5">
                      <Stethoscope className="w-3 h-3" />
                      {clinic._count?.services ?? 0} خدمة
                    </Badge>
                    {(clinic.id === currentClinicId || (!currentClinicId && (clinics || []).indexOf(clinic) === 0)) && (
                      <Badge className="bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400 gap-1 text-[10px] px-2 py-0.5">
                        <CalendarDays className="w-3 h-3" />
                        {(todayAppointments || []).length} مواعيد اليوم
                      </Badge>
                    )}
                  </div>

                  {/* Working Hours Badge */}
                  {clinic.workingHours && (
                    <div className="flex items-center gap-1.5 mb-3">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                        <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                          ساعات العمل اليوم: {formatWorkingHours(clinic.workingHours)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 text-sm text-muted-foreground">
                    {clinic.address && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{clinic.address}</span>
                      </div>
                    )}
                    {clinic.phone && (
                      <div className="flex items-center gap-2" dir="ltr">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-right" dir="rtl">{clinic.phone}</span>
                      </div>
                    )}
                    {clinic.email && (
                      <div className="flex items-center gap-2" dir="ltr">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-right truncate" dir="rtl">{clinic.email}</span>
                      </div>
                    )}
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="flex items-center gap-1.5 mt-4 pt-3 border-t">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`text-xs gap-1 ${isSelected ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' : ''}`}
                      onClick={() => {
                        setCurrentClinic(clinic.id)
                        toast({ title: `تم تحديد ${clinic.name} كعيادة حالية` })
                      }}
                    >
                      <Stethoscope className="w-3.5 h-3.5" />
                      {isSelected ? 'الحالية' : 'تحديد'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs gap-1 hover:text-emerald-600"
                      onClick={() => {
                        setEditingClinic(clinic)
                        setShowForm(true)
                      }}
                    >
                      <Pencil className="w-3 h-3" />
                      تعديل
                    </Button>
                    <div className="flex-1" />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                      onClick={() =>
                        toggleStatusMutation.mutate({
                          id: clinic.id,
                          isActive: !clinic.isActive,
                        })
                      }
                    >
                      {clinic.isActive ? (
                        <>
                          <Archive className="w-3.5 h-3.5 ml-1" />
                          أرشفة
                        </>
                      ) : (
                        <>
                          <ArchiveRestore className="w-3.5 h-3.5 ml-1" />
                          تفعيل
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Clinic Form Dialog */}
      <ClinicFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open)
          if (!open) setEditingClinic(null)
        }}
        clinic={editingClinic}
        onSubmit={(data) => {
          if (editingClinic) {
            updateMutation.mutate({ id: editingClinic.id, data })
          } else {
            createMutation.mutate(data)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}

function ClinicFormDialog({
  open,
  onOpenChange,
  clinic,
  onSubmit,
  isPending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  clinic: any
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const [form, setForm] = useState({
    name: '',
    nameEn: '',
    address: '',
    phone: '',
    email: '',
    workingHours: '',
  })

  // Reset form when clinic changes using prevClinic pattern
  const [prevClinic, setPrevClinic] = useState(clinic)
  const [prevOpen, setPrevOpen] = useState(open)
  if (clinic !== prevClinic || (open && !prevOpen)) {
    setPrevClinic(clinic)
    setPrevOpen(open)
    if (clinic) {
      setForm({
        name: clinic.name || '',
        nameEn: clinic.nameEn || '',
        address: clinic.address || '',
        phone: clinic.phone || '',
        email: clinic.email || '',
        workingHours: clinic.workingHours || '',
      })
    } else {
      setForm({ name: '', nameEn: '', address: '', phone: '', email: '', workingHours: '' })
    }
  }
  if (!open && prevOpen) {
    setPrevOpen(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>{clinic ? 'تعديل العيادة' : 'إضافة عيادة جديدة'}</DialogTitle>
          <DialogDescription className="sr-only">
            {clinic ? 'نموذج تعديل بيانات العيادة' : 'نموذج إضافة عيادة جديدة'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>الاسم *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>الاسم بالإنجليزية</Label>
            <Input
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              dir="ltr"
            />
          </div>
          <div className="space-y-2">
            <Label>العنوان</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>الهاتف</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              dir="ltr"
            />
          </div>
          <div className="space-y-2">
            <Label>البريد الإلكتروني</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              dir="ltr"
            />
          </div>
          <div className="space-y-2">
            <Label>ساعات العمل</Label>
            <Input
              value={form.workingHours}
              onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
              placeholder="مثال: السبت - الخميس 9:00 - 18:00"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : clinic ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
