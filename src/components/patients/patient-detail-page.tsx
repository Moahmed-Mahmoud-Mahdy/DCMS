'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
  CreditCard,
  Stethoscope,
  User,
  MapPin,
  Heart,
  AlertTriangle,
  Clock,
  SmilePlus,
  Trash2,
  Pencil,
} from 'lucide-react'
import { DentalChart, type ToothData, type ToothStatus } from '@/components/patients/dental-chart'
import { TreatmentDialog } from '@/components/patients/treatment-dialog'
import { toothNames, treatmentStatusLabels, treatmentStatusColors } from '@/components/patients/dental-chart-utils'
import { toast } from 'sonner'

export function PatientDetailPage() {
  const { token, currentClinicId } = useAuthStore()
  const { pageParams, goBack } = useNavigationStore()
  const patientId = pageParams.id

  const [selectedTooth, setSelectedTooth] = useState<number | null>(null)
  const [treatmentDialogOpen, setTreatmentDialogOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<{
    id: string
    serviceId: string
    status: string
    notes?: string
  } | null>(null)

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
    // For each tooth that has treatments, determine the worst status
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

    // Convert to array of ToothData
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

  const totalPaid = (payments || []).reduce((sum, p) => sum + (p.paid || 0), 0)
  const totalAmount = (payments || []).reduce((sum, p) => sum + (p.amount || 0), 0)
  const totalRemaining = totalAmount - totalPaid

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient Info Card */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" />
              معلومات المريض
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-2xl font-bold text-emerald-600 mx-auto">
              {patient.name?.charAt(0)}
            </div>
            <div className="text-center">
              <p className="font-semibold text-lg">{patient.name}</p>
              <p className="text-sm text-muted-foreground">
                {patient.gender === 'male' ? 'ذكر' : patient.gender === 'female' ? 'أنثى' : '-'}
                {patient.dateOfBirth ? ` • ${new Date(patient.dateOfBirth).toLocaleDateString('ar')}` : ''}
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t">
              <InfoRow icon={Phone} label="الهاتف" value={patient.phone} dir="ltr" />
              {patient.phone2 && <InfoRow icon={Phone} label="هاتف إضافي" value={patient.phone2} dir="ltr" />}
              {patient.email && <InfoRow icon={Mail} label="البريد" value={patient.email} dir="ltr" />}
              {patient.address && <InfoRow icon={MapPin} label="العنوان" value={patient.address} />}
            </div>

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
          </CardContent>
        </Card>

        {/* Tabs: Appointments, Dental Chart & Payments */}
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
              <TabsTrigger value="history" className="gap-1.5">
                <Stethoscope className="w-4 h-4" />
                سجل العلاج ({pastAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="payments" className="gap-1.5">
                <CreditCard className="w-4 h-4" />
                المدفوعات ({(payments || []).length})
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
              {/* Payment summary */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <Card className="shadow-sm">
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">إجمالي المبلغ</p>
                    <p className="text-lg font-bold">{totalAmount.toLocaleString()} ر.س</p>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">المدفوع</p>
                    <p className="text-lg font-bold text-green-600">{totalPaid.toLocaleString()} ر.س</p>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">المتبقي</p>
                    <p className="text-lg font-bold text-red-600">{totalRemaining.toLocaleString()} ر.س</p>
                  </CardContent>
                </Card>
              </div>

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
                              <TableCell className="font-medium">{p.amount?.toLocaleString()} ر.س</TableCell>
                              <TableCell className="text-green-600">{p.paid?.toLocaleString()} ر.س</TableCell>
                              <TableCell className="text-red-600">{p.remaining?.toLocaleString()} ر.س</TableCell>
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
