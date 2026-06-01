'use client'

import { useState, useMemo, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ArrowRight,
  Phone,
  Mail,
  CalendarDays,
  CalendarPlus,
  CreditCard,
  Printer,
  Stethoscope,
  User,
  MapPin,
  Heart,
  AlertTriangle,
  Clock,
  SmilePlus,
  Trash2,
  Pencil,
  Activity,
  DollarSign,
  TrendingUp,
  CheckCircle,
  MessageCircle,
  Pin,
  Plus,
  StickyNote,
} from 'lucide-react'
import { DentalChart, type ToothData, type ToothStatus } from '@/components/patients/dental-chart'
import { TreatmentDialog } from '@/components/patients/treatment-dialog'
import { toothNames, treatmentStatusLabels, treatmentStatusColors } from '@/components/patients/dental-chart-utils'
import { toast } from 'sonner'

// Helper: Format phone number for WhatsApp (Egyptian code +2)
function formatPhoneForWhatsApp(phone: string): string {
  if (!phone) return ''
  let cleaned = phone.replace(/[\s\-\(\)]/g, '')
  if (cleaned.startsWith('+')) return cleaned.substring(1)
  if (cleaned.startsWith('00')) return cleaned.substring(2)
  if (cleaned.startsWith('0')) return '2' + cleaned.substring(1)
  if (!cleaned.startsWith('2')) return '2' + cleaned
  return cleaned
}

export function PatientDetailPage() {
  const { token, currentClinicId } = useAuthStore()
  const { pageParams, goBack, navigate } = useNavigationStore()
  const patientId = pageParams.id

  const [selectedTooth, setSelectedTooth] = useState<number | null>(null)
  const [treatmentDialogOpen, setTreatmentDialogOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<{
    id: string
    serviceId: string
    status: string
    notes?: string
  } | null>(null)

  // Sticky Notes states
  const [newNoteContent, setNewNoteContent] = useState('')
  const [newNoteColor, setNewNoteColor] = useState('yellow')
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [editingNoteContent, setEditingNoteContent] = useState('')

  const { data: patient, isLoading } = useQuery({
    queryKey: ['patient-detail', patientId],
    queryFn: async () => {
      const res = await fetch(`/api/patients/${patientId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load patient')
      return res.json() as Promise<any>
    },
    enabled: !!patientId,
  })

  const { data: appointments } = useQuery({
    queryKey: ['patient-appointments', patientId],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        patientId: patientId || '',
      })
      const res = await fetch(`/api/appointments?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!patientId && !!currentClinicId,
  })

  const { data: payments } = useQuery({
    queryKey: ['patient-payments', patientId],
    queryFn: async () => {
      const res = await fetch(`/api/payments?clinicId=${currentClinicId}&patientId=${patientId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!patientId && !!currentClinicId,
  })

  // Fetch treatments for this patient
  const { data: treatments = [] } = useQuery({
    queryKey: ['treatments', patientId],
    queryFn: async () => {
      const res = await fetch(`/api/treatments?patientId=${patientId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!patientId,
  })

  // Build tooth data map from treatments
  const teethData: ToothData[] = useMemo(() => {
    const toothMap = new Map<number, { status: ToothStatus; treatmentName?: string; notes?: string }>()

    const statusPriority: Record<string, number> = {
      needs_attention: 4,
      in_progress: 3,
      scheduled: 2,
      treated: 1,
    }

    for (const t of treatments) {
      if (!t.toothNo) continue
      const toothNo = parseInt(t.toothNo, 10)
      if (isNaN(toothNo) || toothNo < 1 || toothNo > 32) continue

      const existing = toothMap.get(toothNo)
      const tStatus = (t.status || 'treated') as ToothStatus
      const existingPriority = statusPriority[existing?.status || 'healthy'] || 0
      const newPriority = statusPriority[tStatus] || 0

      if (!existing || newPriority > existingPriority) {
        toothMap.set(toothNo, {
          status: tStatus,
          treatmentName: t.service?.name || '',
          notes: t.notes || undefined,
        })
      }
    }

    return Array.from(toothMap.entries()).map(([number, data]) => ({
      number,
      ...data,
    }))
  }, [treatments])

  // Treatments for the currently selected tooth
  const selectedToothTreatments = useMemo(() => {
    if (!selectedTooth) return []
    return treatments.filter((t: any) => t.toothNo === String(selectedTooth))
  }, [treatments, selectedTooth])

  // Build unified timeline from all patient interactions
  const timeline = useMemo(() => {
    const items: Array<{
      id: string
      type: 'appointment' | 'treatment' | 'payment'
      date: Date
      description: string
      status?: string
      icon: React.ElementType
      color: string
      bgColor: string
    }> = []

    for (const apt of appointments || []) {
      const statusMap: Record<string, string> = {
        PENDING: 'بانتظار التأكيد',
        CONFIRMED: 'مؤكد',
        ARRIVED: 'حضر',
        IN_TREATMENT: 'تحت العلاج',
        COMPLETED: 'مكتمل',
        CANCELLED: 'ملغي',
        NO_SHOW: 'لم يحضر',
      }
      items.push({
        id: apt.id,
        type: 'appointment',
        date: new Date(apt.date),
        description: `موعد: ${apt.service?.name || apt.serviceName || 'خدمة'}`,
        status: statusMap[apt.status] || apt.status,
        icon: CalendarDays,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
      })
    }

    for (const t of treatments) {
      const statusMap: Record<string, string> = {
        treated: 'مكتمل',
        in_progress: 'قيد التنفيذ',
        needs_attention: 'يحتاج انتباه',
        scheduled: 'مجدول',
      }
      const toothLabel = t.toothNo ? ` سن #${t.toothNo}` : ''
      items.push({
        id: t.id,
        type: 'treatment',
        date: new Date(t.date),
        description: `علاج: ${t.service?.name || 'إجراء'}${toothLabel}`,
        status: statusMap[t.status] || t.status,
        icon: Stethoscope,
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-100 dark:bg-blue-900/30',
      })
    }

    for (const p of payments || []) {
      const statusMap: Record<string, string> = {
        PENDING: 'معلق',
        PARTIAL: 'جزئي',
        PAID: 'مدفوع',
        REFUNDED: 'مسترد',
      }
      items.push({
        id: p.id,
        type: 'payment',
        date: new Date(p.createdAt),
        description: `دفعة: ${p.amount?.toLocaleString() || 0} ج.م`,
        status: statusMap[p.status] || p.status,
        icon: CreditCard,
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-100 dark:bg-amber-900/30',
      })
    }

    // Sort by date descending (newest first)
    items.sort((a, b) => b.date.getTime() - a.date.getTime())
    return items
  }, [appointments, treatments, payments])

  // Delete treatment mutation
  const queryClient = useQueryClient()
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/treatments/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل حذف العلاج')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['treatments', patientId] })
      toast.success('تم حذف العلاج')
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // ==========================================
  // Patient Notes (Sticky Notes)
  // ==========================================
  const { data: patientNotes = [] } = useQuery({
    queryKey: ['patient-notes', patientId],
    queryFn: async () => {
      const res = await fetch(`/api/patient-notes?patientId=${patientId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!patientId,
  })

  const createNoteMutation = useMutation({
    mutationFn: async (data: { content: string; color: string }) => {
      const res = await fetch('/api/patient-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...data, patientId }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء الملاحظة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-notes', patientId] })
      toast.success('تم إنشاء الملاحظة')
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const updateNoteMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { content?: string; color?: string; isPinned?: boolean } }) => {
      const res = await fetch(`/api/patient-notes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الملاحظة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-notes', patientId] })
      toast.success('تم تحديث الملاحظة')
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const deleteNoteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/patient-notes/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل حذف الملاحظة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-notes', patientId] })
      toast.success('تم حذف الملاحظة')
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleToothDoubleClick = (toothNumber: number) => {
    setSelectedTooth(toothNumber)
    setEditingTreatment(null)
    setTreatmentDialogOpen(true)
  }

  const handleEditTreatment = (treatment: any) => {
    setSelectedTooth(parseInt(treatment.toothNo, 10))
    setEditingTreatment({
      id: treatment.id,
      serviceId: treatment.serviceId,
      status: treatment.status,
      notes: treatment.notes,
    })
    setTreatmentDialogOpen(true)
  }

  const handleDeleteTreatment = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا العلاج؟')) {
      deleteMutation.mutate(id)
    }
  }

  // Calculate age from dateOfBirth
  const calculateAge = (dateOfBirth: string | null | undefined): string | null => {
    if (!dateOfBirth) return null
    const dob = new Date(dateOfBirth)
    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const monthDiff = today.getMonth() - dob.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--
    }
    return age >= 0 ? String(age) : null
  }

  // Print patient card handler - must be before early returns for hooks rule
  const handlePrintCard = useCallback(() => {
    if (!patient) return
    const printWindow = window.open('', '_blank', 'width=400,height=300')
    if (!printWindow) return
    const clinicName = 'عيادة الأسنان'
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <title>بطاقة مريض</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap');
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Tajawal', sans-serif; padding: 20px; direction: rtl; }
          .card { border: 2px solid #10b981; border-radius: 12px; padding: 24px; max-width: 350px; margin: auto; }
          .header { background: linear-gradient(to left, #10b981, #14b8a6); color: white; text-align: center; padding: 16px; margin: -24px -24px 20px -24px; border-radius: 10px 10px 0 0; }
          .header h2 { font-size: 18px; margin-bottom: 4px; }
          .header p { font-size: 12px; opacity: 0.9; }
          .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #e5e7eb; }
          .row:last-child { border-bottom: none; }
          .label { color: #6b7280; font-size: 13px; }
          .value { font-weight: 700; font-size: 13px; color: #1f2937; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <h2>${clinicName}</h2>
            <p>بطاقة مريض</p>
          </div>
          <div class="row"><span class="label">الاسم</span><span class="value">${patient.name || '-'}</span></div>
          <div class="row"><span class="label">الهاتف</span><span class="value">${patient.phone || '-'}</span></div>
          <div class="row"><span class="label">رقم المريض</span><span class="value">${patient.id ? patient.id.slice(0, 8).toUpperCase() : '-'}</span></div>
          <div class="row"><span class="label">الجنس</span><span class="value">${patient.gender === 'male' ? 'ذكر' : patient.gender === 'female' ? 'أنثى' : '-'}</span></div>
          <div class="row"><span class="label">تاريخ التسجيل</span><span class="value">${new Date(patient.createdAt).toLocaleDateString('ar')}</span></div>
        </div>
        <script>window.onload=function(){window.print();}</script>
      </body>
      </html>
    `)
    printWindow.document.close()
  }, [patient])

  // Group timeline items by date - must be before early returns for hooks rule
  const groupedTimeline = useMemo(() => {
    const groups: Array<{
      dateKey: string
      dateLabel: string
      items: typeof timeline
    }> = []
    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toISOString().split('T')[0]

    for (const item of timeline) {
      const dateKey = item.date.toISOString().split('T')[0]
      let dateLabel: string
      if (dateKey === todayStr) {
        dateLabel = 'اليوم'
      } else if (dateKey === yesterdayStr) {
        dateLabel = 'أمس'
      } else {
        dateLabel = item.date.toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' })
      }

      let group = groups.find(g => g.dateKey === dateKey)
      if (!group) {
        group = { dateKey, dateLabel, items: [] }
        groups.push(group)
      }
      group.items.push(item)
    }
    return groups
  }, [timeline])

  // Computed stats for summary row - must be before early returns
  const totalPaid = (payments || []).reduce((sum, p) => sum + (p.paid || 0), 0)
  const totalAmount = (payments || []).reduce((sum, p) => sum + (p.amount || 0), 0)
  const totalAppointmentsCount = (appointments || []).length
  const completedTreatmentsCount = treatments.filter((t: any) => t.status === 'treated').length
  const totalPaymentsAmount = (payments || []).reduce((sum: number, p: any) => sum + (p.paid || 0), 0)
  const remainingAmount = totalAmount - totalPaid

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl lg:col-span-2" />
        </div>
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p>لم يتم العثور على المريض</p>
        <Button variant="outline" className="mt-4" onClick={goBack}>
          <ArrowRight className="w-4 h-4 ml-1" />
          العودة
        </Button>
      </div>
    )
  }

  const upcomingAppointments = (appointments || []).filter(
    (a) => a.status !== 'COMPLETED' && a.status !== 'CANCELLED'
  )
  const pastAppointments = (appointments || []).filter(
    (a) => a.status === 'COMPLETED' || a.status === 'CANCELLED'
  )

  const totalRemaining = totalAmount - totalPaid
  const paymentProgress = totalAmount > 0 ? Math.round((totalPaid / totalAmount) * 100) : 0
  const age = calculateAge(patient.dateOfBirth)

  // Format time to 12h Arabic format
  const formatTimeArabic = (date: Date) => {
    const hours = date.getHours()
    const minutes = date.getMinutes()
    const period = hours >= 12 ? 'م' : 'ص'
    const displayHours = hours % 12 || 12
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={goBack}>
          <ArrowRight className="w-5 h-5" />
        </Button>
        <h2 className="text-2xl font-bold">{patient.name}</h2>
        <Badge variant={patient.isArchived ? 'secondary' : 'default'} className={patient.isArchived ? '' : 'bg-emerald-100 text-emerald-700'}>
          {patient.isArchived ? 'مؤرشف' : 'نشط'}
        </Badge>
      </div>

      {/* Quick Action Buttons Bar */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
          onClick={() => navigate('appointments')}
        >
          <CalendarPlus className="w-4 h-4" />
          حجز موعد
        </Button>
        <Button
          variant="outline"
          className="gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
          onClick={() => navigate('payments')}
        >
          <CreditCard className="w-4 h-4" />
          إضافة دفعة
        </Button>
        <Button
          variant="outline"
          className="gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
          onClick={handlePrintCard}
        >
          <Printer className="w-4 h-4" />
          طباعة بطاقة
        </Button>
        <Button
          variant="outline"
          className="gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
          onClick={() => navigate('patients')}
        >
          <Pencil className="w-4 h-4" />
          تعديل البيانات
        </Button>
      </div>

      {/* Patient Summary Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="shadow-sm border-r-4 border-r-emerald-500">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
              <CalendarDays className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">إجمالي المواعيد</p>
              <p className="text-lg font-bold">{totalAppointmentsCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-r-4 border-r-green-500">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-50 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">العلاجات المكتملة</p>
              <p className="text-lg font-bold">{completedTreatmentsCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-r-4 border-r-teal-500">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">إجمالي المدفوعات</p>
              <p className="text-lg font-bold">{totalPaymentsAmount.toLocaleString()} <span className="text-xs font-normal">ج.م</span></p>
            </div>
          </CardContent>
        </Card>
        <Card className={`shadow-sm border-r-4 ${remainingAmount > 0 ? 'border-r-red-500' : 'border-r-emerald-500'}`}>
          <CardContent className="p-3 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${remainingAmount > 0 ? 'bg-red-50 dark:bg-red-900/30' : 'bg-emerald-50 dark:bg-emerald-900/30'}`}>
              <AlertTriangle className={`w-5 h-5 ${remainingAmount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">المتبقي</p>
              <p className={`text-lg font-bold ${remainingAmount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{remainingAmount.toLocaleString()} <span className="text-xs font-normal">ج.م</span></p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Enhanced Patient Info Card */}
        <Card className="shadow-sm overflow-hidden">
          {/* Gradient Header */}
          <div className="bg-gradient-to-l from-emerald-500 to-teal-600 p-6 text-white relative">
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-3xl font-bold border-4 border-white/30 shadow-lg mb-3">
                {patient.name?.charAt(0)}
              </div>
              <h3 className="text-xl font-bold">{patient.name}</h3>
              <p className="text-emerald-100 text-sm mt-1">
                {patient.gender === 'male' ? 'ذكر' : patient.gender === 'female' ? 'أنثى' : ''}
                {age ? ` • ${age} سنة` : ''}
              </p>
              {patient.isArchived ? (
                <Badge className="mt-2 bg-white/20 text-white border-0 backdrop-blur-sm">مؤرشف</Badge>
              ) : (
                <Badge className="mt-2 bg-white/20 text-white border-0 backdrop-blur-sm">نشط</Badge>
              )}
            </div>
          </div>

          <CardContent className="p-5 space-y-4">
            {/* Patient Since */}
            <div className="flex items-center gap-2 text-sm bg-emerald-50 dark:bg-emerald-900/20 p-2.5 rounded-lg">
              <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-muted-foreground">مريض منذ:</span>
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                {new Date(patient.createdAt).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>

            {/* Contact Info */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <InfoRow icon={Phone} label="الهاتف" value={patient.phone} dir="ltr" />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 shrink-0"
                  title="مراسلة واتساب"
                  onClick={() => {
                    const message = `مرحباً ${patient.name}، تحياتنا من عيادة الأسنان.`
                    const phone = formatPhoneForWhatsApp(patient.phone)
                    if (phone) {
                      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank')
                    } else {
                      toast.error('لا يوجد رقم هاتف للمريض')
                    }
                  }}
                >
                  <MessageCircle className="w-4 h-4" />
                </Button>
              </div>
              {patient.phone2 && (
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <InfoRow icon={Phone} label="هاتف إضافي" value={patient.phone2} dir="ltr" />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 shrink-0"
                    title="مراسلة واتساب"
                    onClick={() => {
                      const message = `مرحباً ${patient.name}، تحياتنا من عيادة الأسنان.`
                      const phone = formatPhoneForWhatsApp(patient.phone2)
                      if (phone) {
                        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank')
                      } else {
                        toast.error('لا يوجد رقم هاتف')
                      }
                    }}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </Button>
                </div>
              )}
              {patient.email && <InfoRow icon={Mail} label="البريد" value={patient.email} dir="ltr" />}
              {patient.address && <InfoRow icon={MapPin} label="العنوان" value={patient.address} />}
            </div>

            {/* Medical Notes */}
            {patient.medicalNotes && (
              <div className="pt-3 border-t">
                <div className="flex items-center gap-2 mb-1">
                  <Heart className="w-4 h-4 text-red-500" />
                  <p className="text-sm font-medium">ملاحظات طبية</p>
                </div>
                <p className="text-sm text-muted-foreground bg-red-50 dark:bg-red-900/10 p-2 rounded-lg">
                  {patient.medicalNotes}
                </p>
              </div>
            )}

            {/* Allergies */}
            {patient.allergies && (
              <div className="pt-3 border-t">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  <p className="text-sm font-medium">الحساسية</p>
                </div>
                <p className="text-sm text-muted-foreground bg-orange-50 dark:bg-orange-900/10 p-2 rounded-lg">
                  {patient.allergies}
                </p>
              </div>
            )}

            {/* Financial Summary Row */}
            <div className="pt-3 border-t">
              <p className="text-sm font-medium mb-3 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                الملخص المالي
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-muted/50 p-2 rounded-lg">
                  <p className="text-xs text-muted-foreground">الإجمالي</p>
                  <p className="text-sm font-bold">{totalAmount.toLocaleString()}</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
                  <p className="text-xs text-muted-foreground">المدفوع</p>
                  <p className="text-sm font-bold text-green-600 dark:text-green-400">{totalPaid.toLocaleString()}</p>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 p-2 rounded-lg">
                  <p className="text-xs text-muted-foreground">المتبقي</p>
                  <p className="text-sm font-bold text-red-600 dark:text-red-400">{totalRemaining.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs: Appointments, Dental Chart, Timeline, History, Payments */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="upcoming" dir="rtl">
            <TabsList className="w-full justify-start flex-wrap">
              <TabsTrigger value="upcoming" className="gap-1.5">
                <Clock className="w-4 h-4" />
                المواعيد ({upcomingAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="dental-chart" className="gap-1.5">
                <SmilePlus className="w-4 h-4" />
                خريطة الأسنان
              </TabsTrigger>
              <TabsTrigger value="timeline" className="gap-1.5">
                <Activity className="w-4 h-4" />
                الجدول الزمني
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-1.5">
                <Stethoscope className="w-4 h-4" />
                سجل العلاج ({pastAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="payments" className="gap-1.5">
                <CreditCard className="w-4 h-4" />
                المدفوعات ({(payments || []).length})
              </TabsTrigger>
              <TabsTrigger value="notes" className="gap-1.5">
                <StickyNote className="w-4 h-4" />
                ملاحظات سريعة ({patientNotes.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="mt-4">
              {upcomingAppointments.length === 0 ? (
                <EmptyState icon={CalendarDays} message="لا توجد مواعيد قادمة" />
              ) : (
                <Card className="shadow-sm">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>التاريخ</TableHead>
                            <TableHead>الوقت</TableHead>
                            <TableHead>الخدمة</TableHead>
                            <TableHead>الحالة</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {upcomingAppointments.map((apt) => (
                            <TableRow key={apt.id}>
                              <TableCell>{new Date(apt.date).toLocaleDateString('ar')}</TableCell>
                              <TableCell dir="ltr" className="text-right">{apt.startTime} - {apt.endTime}</TableCell>
                              <TableCell>{apt.service?.name || apt.serviceName || '-'}</TableCell>
                              <TableCell>
                                <AppointmentStatusBadge status={apt.status} />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="dental-chart" className="mt-4 space-y-4">
              {/* Dental Chart Card */}
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <SmilePlus className="w-5 h-5 text-emerald-600" />
                    خريطة الأسنان
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {patient.name} — انقر مرتين على أي سن لإضافة علاج
                  </p>
                </CardHeader>
                <CardContent>
                  <DentalChart
                    teeth={teethData}
                    selectedTooth={selectedTooth}
                    onToothSelect={setSelectedTooth}
                    onToothDoubleClick={handleToothDoubleClick}
                  />
                </CardContent>
              </Card>

              {/* Selected tooth treatments */}
              {selectedTooth && (
                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        🦷 علاجات سن #{selectedTooth}
                        <span className="text-sm text-muted-foreground font-normal">
                          ({toothNames[selectedTooth]})
                        </span>
                      </CardTitle>
                      <Button
                        size="sm"
                        className="gap-1"
                        onClick={() => {
                          setEditingTreatment(null)
                          setTreatmentDialogOpen(true)
                        }}
                      >
                        <SmilePlus className="w-3.5 h-3.5" />
                        إضافة علاج
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {selectedToothTreatments.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground">
                        <SmilePlus className="w-8 h-8 mx-auto mb-2 opacity-20" />
                        <p className="text-sm">لا توجد علاجات لهذا السن</p>
                        <p className="text-xs mt-1">انقر مرتين على السن أو اضغط الزر أعلاه لإضافة علاج</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>الإجراء</TableHead>
                              <TableHead>الحالة</TableHead>
                              <TableHead>التاريخ</TableHead>
                              <TableHead>ملاحظات</TableHead>
                              <TableHead className="w-[80px]">إجراءات</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedToothTreatments.map((t: any) => (
                              <TableRow key={t.id}>
                                <TableCell className="font-medium">
                                  {t.service?.name || '-'}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant="secondary"
                                    className={treatmentStatusColors[t.status] || ''}
                                  >
                                    {treatmentStatusLabels[t.status] || t.status}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {new Date(t.date).toLocaleDateString('ar')}
                                </TableCell>
                                <TableCell className="max-w-[200px] truncate">
                                  {t.notes || '-'}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7"
                                      onClick={() => handleEditTreatment(t)}
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 text-red-500 hover:text-red-700"
                                      onClick={() => handleDeleteTreatment(t.id)}
                                      disabled={deleteMutation.isPending}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* All treatments summary */}
              {treatments.length > 0 && (
                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-emerald-600" />
                      جميع العلاجات ({treatments.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto max-h-96 overflow-y-auto custom-scrollbar">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>السن</TableHead>
                            <TableHead>الإجراء</TableHead>
                            <TableHead>الحالة</TableHead>
                            <TableHead>التاريخ</TableHead>
                            <TableHead>ملاحظات</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {treatments.map((t: any) => (
                            <TableRow
                              key={t.id}
                              className="cursor-pointer hover:bg-muted/50"
                              onClick={() => setSelectedTooth(t.toothNo ? parseInt(t.toothNo, 10) : null)}
                            >
                              <TableCell>
                                {t.toothNo ? (
                                  <Badge variant="outline" className="font-mono">
                                    #{t.toothNo}
                                  </Badge>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell className="font-medium">
                                {t.service?.name || '-'}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="secondary"
                                  className={treatmentStatusColors[t.status] || ''}
                                >
                                  {treatmentStatusLabels[t.status] || t.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {new Date(t.date).toLocaleDateString('ar')}
                              </TableCell>
                              <TableCell className="max-w-[150px] truncate">
                                {t.notes || '-'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Enhanced Timeline Tab */}
            <TabsContent value="timeline" className="mt-4">
              {timeline.length === 0 ? (
                <EmptyState icon={Activity} message="لا توجد أنشطة مسجلة" />
              ) : (
                <Card className="shadow-sm">
                  <CardContent className="p-6">
                    <div className="space-y-6">
                      {groupedTimeline.map((group, groupIdx) => (
                        <div key={group.dateKey}>
                          {/* Date Header */}
                          <div className="flex items-center gap-3 mb-4">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                              <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <h4 className={`text-sm font-bold ${
                              group.dateLabel === 'اليوم'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : group.dateLabel === 'أمس'
                                  ? 'text-teal-600 dark:text-teal-400'
                                  : 'text-foreground'
                            }`}>
                              {group.dateLabel}
                            </h4>
                            <div className="flex-1 h-px bg-border" />
                            <span className="text-xs text-muted-foreground">{group.items.length} نشاط</span>
                          </div>

                          {/* Items within this date group */}
                          <div className="relative">
                            {/* Connecting dashed line for group */}
                            {group.items.length > 1 && (
                              <div className="absolute top-0 bottom-0 right-[19px] w-0.5 border-r-2 border-dashed border-emerald-200 dark:border-emerald-800" />
                            )}

                            <div className="space-y-4">
                              {group.items.map((item, itemIdx) => {
                                const Icon = item.icon
                                return (
                                  <div
                                    key={item.id}
                                    className="relative flex gap-4 group"
                                    style={{
                                      animation: `fadeInUp 0.4s ease-out ${groupIdx * 100 + itemIdx * 80}ms both`,
                                    }}
                                  >
                                    {/* Timeline dot */}
                                    <div className={`relative z-10 w-10 h-10 rounded-full ${item.bgColor} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                                      <Icon className={`w-5 h-5 ${item.color}`} />
                                    </div>

                                    {/* Timeline content */}
                                    <div className="flex-1 pb-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <p className="font-medium text-sm">{item.description}</p>
                                        {item.status && (
                                          <Badge
                                            variant="secondary"
                                            className={`text-xs ${
                                              item.type === 'appointment'
                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                : item.type === 'treatment'
                                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                            }`}
                                          >
                                            {item.status}
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {formatTimeArabic(item.date)}
                                      </p>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="history" className="mt-4">
              {pastAppointments.length === 0 ? (
                <EmptyState icon={Stethoscope} message="لا يوجد سجل علاج" />
              ) : (
                <Card className="shadow-sm">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>التاريخ</TableHead>
                            <TableHead>الخدمة</TableHead>
                            <TableHead>ملاحظات</TableHead>
                            <TableHead>الحالة</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pastAppointments.map((apt) => (
                            <TableRow key={apt.id}>
                              <TableCell>{new Date(apt.date).toLocaleDateString('ar')}</TableCell>
                              <TableCell>{apt.service?.name || apt.serviceName || '-'}</TableCell>
                              <TableCell className="max-w-[200px] truncate">{apt.notes || '-'}</TableCell>
                              <TableCell>
                                <AppointmentStatusBadge status={apt.status} />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="payments" className="mt-4">
              {/* Enhanced Payment summary with gradient cards */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <Card className="shadow-sm overflow-hidden">
                  <div className="bg-gradient-to-l from-emerald-500 to-emerald-600 p-3 text-white">
                    <p className="text-xs text-emerald-100">إجمالي المبلغ</p>
                    <p className="text-2xl font-bold mt-1">{totalAmount.toLocaleString()}</p>
                    <p className="text-xs text-emerald-200">ج.م</p>
                  </div>
                </Card>
                <Card className="shadow-sm overflow-hidden">
                  <div className="bg-gradient-to-l from-green-500 to-green-600 p-3 text-white">
                    <p className="text-xs text-green-100">المدفوع</p>
                    <p className="text-2xl font-bold mt-1">{totalPaid.toLocaleString()}</p>
                    <p className="text-xs text-green-200">ج.م</p>
                  </div>
                </Card>
                <Card className="shadow-sm overflow-hidden">
                  <div className="bg-gradient-to-l from-red-500 to-red-600 p-3 text-white">
                    <p className="text-xs text-red-100">المتبقي</p>
                    <p className="text-2xl font-bold mt-1">{totalRemaining.toLocaleString()}</p>
                    <p className="text-xs text-red-200">ج.م</p>
                  </div>
                </Card>
              </div>

              {/* Payment Progress Bar */}
              <Card className="shadow-sm mb-4">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                      نسبة السداد
                    </p>
                    <span className="text-sm font-bold text-emerald-600">{paymentProgress}%</span>
                  </div>
                  <Progress value={paymentProgress} className="h-3" />
                  <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                    <span>المدفوع: {totalPaid.toLocaleString()} ج.م</span>
                    <span>الإجمالي: {totalAmount.toLocaleString()} ج.م</span>
                  </div>
                </CardContent>
              </Card>

              {(!payments || payments.length === 0) ? (
                <EmptyState icon={CreditCard} message="لا توجد مدفوعات" />
              ) : (
                <Card className="shadow-sm">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>المبلغ</TableHead>
                            <TableHead>المدفوع</TableHead>
                            <TableHead>المتبقي</TableHead>
                            <TableHead>الطريقة</TableHead>
                            <TableHead>الحالة</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(payments || []).map((p) => (
                            <TableRow key={p.id}>
                              <TableCell className="font-medium">{p.amount?.toLocaleString()} ج.م</TableCell>
                              <TableCell className="text-green-600">{p.paid?.toLocaleString()} ج.م</TableCell>
                              <TableCell className="text-red-600">{p.remaining?.toLocaleString()} ج.م</TableCell>
                              <TableCell>{p.method === 'cash' ? 'نقدي' : p.method === 'card' ? 'بطاقة' : 'تحويل'}</TableCell>
                              <TableCell>
                                <PaymentStatusBadge status={p.status} />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Quick Notes / Sticky Notes Tab */}
            <TabsContent value="notes" className="mt-4 space-y-4">
              {/* Add New Note */}
              <Card className="shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <p className="text-sm font-medium">إضافة ملاحظة جديدة</p>
                  </div>
                  <div className="space-y-3">
                    <textarea
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 resize-none"
                      rows={3}
                      placeholder="اكتب ملاحظتك هنا..."
                      value={newNoteContent}
                      onChange={(e) => setNewNoteContent(e.target.value)}
                    />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">اللون:</span>
                        {(['yellow', 'green', 'blue', 'pink', 'purple'] as const).map((color) => {
                          const colorMap: Record<string, { bg: string; ring: string; label: string }> = {
                            yellow: { bg: 'bg-yellow-300 dark:bg-yellow-600', ring: 'ring-yellow-400', label: 'أصفر' },
                            green: { bg: 'bg-green-300 dark:bg-green-600', ring: 'ring-green-400', label: 'أخضر' },
                            blue: { bg: 'bg-blue-300 dark:bg-blue-600', ring: 'ring-blue-400', label: 'أزرق' },
                            pink: { bg: 'bg-pink-300 dark:bg-pink-600', ring: 'ring-pink-400', label: 'وردي' },
                            purple: { bg: 'bg-purple-300 dark:bg-purple-600', ring: 'ring-purple-400', label: 'بنفسجي' },
                          }
                          const c = colorMap[color]
                          return (
                            <button
                              key={color}
                              className={`w-6 h-6 rounded-full ${c.bg} transition-all ${
                                newNoteColor === color ? `ring-2 ${c.ring} scale-110` : 'hover:scale-105'
                              }`}
                              title={c.label}
                              onClick={() => setNewNoteColor(color)}
                            />
                          )
                        })}
                      </div>
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                        disabled={!newNoteContent.trim() || createNoteMutation.isPending}
                        onClick={() => {
                          createNoteMutation.mutate(
                            { content: newNoteContent.trim(), color: newNoteColor },
                            {
                              onSuccess: () => {
                                setNewNoteContent('')
                                setNewNoteColor('yellow')
                              },
                            },
                          )
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        إضافة
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Notes Grid */}
              {patientNotes.length === 0 ? (
                <EmptyState icon={StickyNote} message="لا توجد ملاحظات سريعة" />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {patientNotes.map((note: any) => {
                    const noteColorMap: Record<string, { bg: string; border: string; header: string; text: string }> = {
                      yellow: {
                        bg: 'bg-yellow-50 dark:bg-yellow-900/20',
                        border: 'border-yellow-200 dark:border-yellow-800',
                        header: 'bg-yellow-100 dark:bg-yellow-900/30',
                        text: 'text-yellow-800 dark:text-yellow-300',
                      },
                      green: {
                        bg: 'bg-green-50 dark:bg-green-900/20',
                        border: 'border-green-200 dark:border-green-800',
                        header: 'bg-green-100 dark:bg-green-900/30',
                        text: 'text-green-800 dark:text-green-300',
                      },
                      blue: {
                        bg: 'bg-blue-50 dark:bg-blue-900/20',
                        border: 'border-blue-200 dark:border-blue-800',
                        header: 'bg-blue-100 dark:bg-blue-900/30',
                        text: 'text-blue-800 dark:text-blue-300',
                      },
                      pink: {
                        bg: 'bg-pink-50 dark:bg-pink-900/20',
                        border: 'border-pink-200 dark:border-pink-800',
                        header: 'bg-pink-100 dark:bg-pink-900/30',
                        text: 'text-pink-800 dark:text-pink-300',
                      },
                      purple: {
                        bg: 'bg-purple-50 dark:bg-purple-900/20',
                        border: 'border-purple-200 dark:border-purple-800',
                        header: 'bg-purple-100 dark:bg-purple-900/30',
                        text: 'text-purple-800 dark:text-purple-300',
                      },
                    }
                    const colors = noteColorMap[note.color] || noteColorMap.yellow
                    const isEditing = editingNoteId === note.id

                    return (
                      <Card
                        key={note.id}
                        className={`shadow-sm border-2 ${colors.border} ${colors.bg} transition-all hover:shadow-md ${
                          note.isPinned ? 'ring-2 ring-emerald-400 dark:ring-emerald-600' : ''
                        }`}
                      >
                        {/* Note Header */}
                        <div className={`flex items-center justify-between px-4 py-2 ${colors.header} rounded-t-lg`}>
                          <div className="flex items-center gap-2">
                            {note.isPinned && (
                              <Pin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 fill-current" />
                            )}
                            <span className="text-xs text-muted-foreground">
                              {new Date(note.createdAt).toLocaleDateString('ar', { month: 'short', day: 'numeric' })}
                              {note.createdAt !== note.updatedAt && ' • معدّل'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-6 w-6 p-0 ${note.isPinned ? 'text-emerald-600' : 'text-muted-foreground'}`}
                              title={note.isPinned ? 'إلغاء التثبيت' : 'تثبيت'}
                              onClick={() => {
                                updateNoteMutation.mutate({
                                  id: note.id,
                                  data: { isPinned: !note.isPinned },
                                })
                              }}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                              title="تعديل"
                              onClick={() => {
                                if (isEditing) {
                                  // Save
                                  updateNoteMutation.mutate(
                                    { id: note.id, data: { content: editingNoteContent } },
                                    { onSuccess: () => setEditingNoteId(null) },
                                  )
                                } else {
                                  setEditingNoteId(note.id)
                                  setEditingNoteContent(note.content)
                                }
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                              title="حذف"
                              onClick={() => {
                                if (confirm('هل أنت متأكد من حذف هذه الملاحظة؟')) {
                                  deleteNoteMutation.mutate(note.id)
                                }
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                        {/* Note Content */}
                        <CardContent className="p-4">
                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 resize-none"
                                rows={3}
                                value={editingNoteContent}
                                onChange={(e) => setEditingNoteContent(e.target.value)}
                                autoFocus
                              />
                              <div className="flex items-center gap-2 justify-end">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs"
                                  onClick={() => setEditingNoteId(null)}
                                >
                                  إلغاء
                                </Button>
                                <Button
                                  size="sm"
                                  className="h-7 bg-emerald-600 hover:bg-emerald-700 text-xs gap-1"
                                  disabled={!editingNoteContent.trim() || updateNoteMutation.isPending}
                                  onClick={() => {
                                    updateNoteMutation.mutate(
                                      { id: note.id, data: { content: editingNoteContent } },
                                      { onSuccess: () => setEditingNoteId(null) },
                                    )
                                  }}
                                >
                                  <CheckCircle className="w-3 h-3" />
                                  حفظ
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <p className={`text-sm whitespace-pre-wrap ${colors.text}`}>{note.content}</p>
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
      </div>

      {/* Treatment Dialog */}
      {selectedTooth && (
        <TreatmentDialog
          key={editingTreatment?.id || 'new'}
          open={treatmentDialogOpen}
          onOpenChange={setTreatmentDialogOpen}
          toothNumber={selectedTooth}
          patientId={patientId || ''}
          clinicId={currentClinicId || ''}
          existingTreatment={editingTreatment}
        />
      )}
    </div>
  )
}

function InfoRow({ icon: Icon, label, value, dir }: { icon: React.ElementType; label: string; value: string; dir?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
      <span className="text-muted-foreground w-20">{label}:</span>
      <span className="font-medium" dir={dir}>{value}</span>
    </div>
  )
}

function AppointmentStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'بانتظار التأكيد', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
    CONFIRMED: { label: 'مؤكد', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
    ARRIVED: { label: 'حضر', className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400' },
    IN_TREATMENT: { label: 'تحت العلاج', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
    COMPLETED: { label: 'مكتمل', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    CANCELLED: { label: 'ملغي', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
    NO_SHOW: { label: 'لم يحضر', className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400' },
  }
  const info = map[status] || map.PENDING
  return <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${info.className}`}>{info.label}</span>
}

function PaymentStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'معلق', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
    PARTIAL: { label: 'جزئي', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
    PAID: { label: 'مدفوع', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    REFUNDED: { label: 'مسترد', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  }
  const info = map[status] || map.PENDING
  return <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${info.className}`}>{info.label}</span>
}

function EmptyState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="py-12 text-center text-muted-foreground">
        <Icon className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p className="text-sm">{message}</p>
      </CardContent>
    </Card>
  )
}
