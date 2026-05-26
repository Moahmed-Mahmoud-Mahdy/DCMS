'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Stethoscope,
  MapPin,
  Clock,
  Phone,
  Mail,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Building2,
  DollarSign,
  Timer,
  User,
  Sparkles,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

// ── Types ────────────────────────────────────────────────────────────
interface ClinicService {
  id: string
  name: string
  nameEn?: string
  price: number
  duration: number
  description?: string
}

interface Clinic {
  id: string
  name: string
  nameEn?: string
  address?: string
  phone?: string
  workingHours?: string
  services: ClinicService[]
}

// ── Time slots from 9:00 AM to 9:00 PM in 30-min intervals ─────────
const TIME_SLOTS: string[] = []
for (let h = 9; h < 21; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:00`)
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:30`)
}

// ── Format time to Arabic AM/PM ─────────────────────────────────────
function formatTimeArabic(time: string): string {
  const [h, m] = time.split(':').map(Number)
  if (h < 12) return `${h}:${String(m).padStart(2, '0')} صباحاً`
  if (h === 12) return `12:${String(m).padStart(2, '0')} مساءً`
  return `${h - 12}:${String(m).padStart(2, '0')} مساءً`
}

// ── Format working hours JSON ───────────────────────────────────────
function formatWorkingHours(wh: string | null | undefined): string {
  if (!wh) return 'غير محدد'
  try {
    const parsed = JSON.parse(wh)
    if (typeof parsed === 'string') return parsed
    if (parsed.from && parsed.to) return `${parsed.from} - ${parsed.to}`
    const dayLabels: Record<string, string> = {
      saturday: 'السبت', sunday: 'الأحد', monday: 'الاثنين',
      tuesday: 'الثلاثاء', wednesday: 'الأربعاء', thursday: 'الخميس', friday: 'الجمعة',
    }
    const entries = Object.entries(parsed)
    const firstOpen = entries.find(([, v]: [string, any]) => v?.open && v?.close)
    if (firstOpen) {
      const [, val] = firstOpen as [string, any]
      return `${val.open} - ${val.close}`
    }
    return 'غير محدد'
  } catch {
    return wh
  }
}

// ── Step indicator ───────────────────────────────────────────────────
function StepIndicator({ current, total }: { current: number; total: number }) {
  const stepLabels = ['اختيار العيادة', 'الخدمة والموعد', 'بيانات المريض']
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold transition-all duration-300 ${
              i < current
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                : i === current
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/40 scale-110'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
            }`}
          >
            {i < current ? <CheckCircle2 className="w-5 h-5" /> : i + 1}
          </div>
          {i < total - 1 && (
            <div
              className={`w-8 sm:w-16 h-0.5 rounded-full transition-colors duration-300 ${
                i < current ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-gray-700'
              }`}
            />
          )}
        </div>
      ))}
      <span className="sr-only">
        الخطوة {current + 1} من {total}: {stepLabels[current]}
      </span>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────
export function BookingPage() {
  const navigate = useNavigationStore((s) => s.navigate)
  const [step, setStep] = useState(0)
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null)
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [patientName, setPatientName] = useState('')
  const [patientPhone, setPatientPhone] = useState('')
  const [patientEmail, setPatientEmail] = useState('')
  const [bookingResult, setBookingResult] = useState<{ appointmentId: string } | null>(null)

  // ── Fetch clinics and services ──────────────────────────────────────
  const { data: bookingData, isLoading } = useQuery({
    queryKey: ['booking-clinics'],
    queryFn: async () => {
      const res = await fetch('/api/booking')
      if (!res.ok) throw new Error('فشل تحميل البيانات')
      return res.json() as Promise<{ clinics: Clinic[] }>
    },
  })

  const clinics = bookingData?.clinics || []
  const selectedClinic = clinics.find((c) => c.id === selectedClinicId)
  const selectedService = selectedClinic?.services.find((s) => s.id === selectedServiceId)

  // ── Get today's date as min for date picker ─────────────────────────
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])

  // ── Booking mutation ────────────────────────────────────────────────
  const bookingMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clinicId: selectedClinicId,
          serviceId: selectedServiceId,
          patientName,
          patientPhone,
          patientEmail: patientEmail || undefined,
          date: selectedDate,
          startTime: selectedTime,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'فشل الحجز')
      return data
    },
    onSuccess: (data) => {
      setBookingResult({ appointmentId: data.appointmentId })
      toast({ title: 'تم الحجز بنجاح!', description: 'سيتم التواصل معك لتأكيد الموعد' })
    },
    onError: (error: Error) => {
      toast({ title: 'فشل الحجز', description: error.message, variant: 'destructive' })
    },
  })

  // ── Step navigation ─────────────────────────────────────────────────
  const canGoNext = () => {
    if (step === 0) return !!selectedClinicId
    if (step === 1) return !!selectedServiceId && !!selectedDate && !!selectedTime
    if (step === 2) return patientName.trim().length >= 2 && patientPhone.trim().length >= 8
    return false
  }

  const goNext = () => {
    if (step === 2) {
      bookingMutation.mutate()
    } else {
      setStep(step + 1)
    }
  }

  const goBack = () => {
    if (step > 0) setStep(step - 1)
  }

  // ── Success screen ──────────────────────────────────────────────────
  if (bookingResult) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-gray-950 dark:via-emerald-950 dark:to-gray-950 p-4" dir="rtl">
        <Card className="max-w-md w-full shadow-2xl border-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl">
          <CardContent className="p-8 text-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/30">
              <CheckCircle2 className="w-14 h-14 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mb-2">
              تم الحجز بنجاح!
            </h2>
            <p className="text-muted-foreground mb-4">
              تم حجز موعدك بنجاح. سيتم التواصل معك قريباً لتأكيد الموعد.
            </p>
            <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-4 mb-6 border border-emerald-200 dark:border-emerald-800">
              <p className="text-sm text-muted-foreground mb-1">رقم الحجز</p>
              <p className="text-lg font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {bookingResult.appointmentId}
              </p>
            </div>
            <div className="space-y-2 text-sm text-muted-foreground mb-6">
              <p>العيادة: <span className="font-medium text-foreground">{selectedClinic?.name}</span></p>
              <p>الخدمة: <span className="font-medium text-foreground">{selectedService?.name}</span></p>
              <p>التاريخ: <span className="font-medium text-foreground">{selectedDate}</span></p>
              <p>الوقت: <span className="font-medium text-foreground">{formatTimeArabic(selectedTime)}</span></p>
            </div>
            <Button
              onClick={() => navigate('dashboard')}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg"
            >
              العودة للرئيسية
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Loading state ───────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-gray-950 dark:via-emerald-950 dark:to-gray-950" dir="rtl">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">جاري تحميل بيانات العيادات...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-gray-950 dark:via-emerald-950 dark:to-gray-950" dir="rtl">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xl">
        <div className="max-w-4xl mx-auto px-4 py-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm mb-4 shadow-lg">
            <Stethoscope className="w-9 h-9" />
          </div>
          <h1 className="text-3xl font-bold mb-2">حجز موعد أونلاين</h1>
          <p className="text-emerald-100 text-lg">احجز موعدك في عيادة الأسنان بسهولة وسرعة</p>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-4xl mx-auto px-4 -mt-6">
        <Card className="shadow-2xl border-0 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
          <CardContent className="p-6 sm:p-8">
            {/* Step indicator */}
            <StepIndicator current={step} total={3} />

            {/* Step 0: Select Clinic */}
            {step === 0 && (
              <div className="space-y-4 animate-in fade-in-0 duration-300">
                <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
                  <Building2 className="w-5 h-5 text-emerald-600" />
                  اختر العيادة
                </h2>
                {clinics.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>لا توجد عيادات متاحة حالياً</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {clinics.map((clinic) => (
                      <button
                        key={clinic.id}
                        onClick={() => {
                          setSelectedClinicId(clinic.id)
                          setSelectedServiceId(null)
                        }}
                        className={`text-right p-5 rounded-xl border-2 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 ${
                          selectedClinicId === clinic.id
                            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-md ring-2 ring-emerald-500/30'
                            : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-emerald-300 dark:hover:border-emerald-700'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                            selectedClinicId === clinic.id
                              ? 'bg-emerald-500 text-white shadow-md'
                              : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                          }`}>
                            <Building2 className="w-6 h-6" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-base mb-1">{clinic.name}</h3>
                            {clinic.address && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{clinic.address}</span>
                              </p>
                            )}
                            {clinic.phone && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                                <Phone className="w-3.5 h-3.5 shrink-0" />
                                <span dir="ltr">{clinic.phone}</span>
                              </p>
                            )}
                            <div className="flex items-center gap-1.5 mt-1.5">
                              <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span className="text-xs text-emerald-600 dark:text-emerald-400">
                                {formatWorkingHours(clinic.workingHours)}
                              </span>
                            </div>
                            <div className="mt-2">
                              <Badge variant="secondary" className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                {clinic.services.length} خدمة متاحة
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step 1: Select Service + Date/Time */}
            {step === 1 && selectedClinic && (
              <div className="space-y-6 animate-in fade-in-0 duration-300">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-emerald-600" />
                    اختر الخدمة والموعد
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    العيادة: <span className="font-medium text-foreground">{selectedClinic.name}</span>
                  </p>
                </div>

                {/* Services */}
                <div>
                  <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-emerald-600" />
                    الخدمات المتاحة
                  </h3>
                  {selectedClinic.services.length === 0 ? (
                    <p className="text-muted-foreground text-sm py-4 text-center">لا توجد خدمات متاحة</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedClinic.services.map((service) => (
                        <button
                          key={service.id}
                          onClick={() => setSelectedServiceId(service.id)}
                          className={`text-right p-4 rounded-xl border-2 transition-all duration-200 hover:shadow-md ${
                            selectedServiceId === service.id
                              ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 ring-2 ring-emerald-500/30'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-emerald-300 dark:hover:border-emerald-700'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-sm">{service.name}</h4>
                              {service.description && (
                                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{service.description}</p>
                              )}
                            </div>
                            {selectedServiceId === service.id && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-3">
                            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                              <DollarSign className="w-3.5 h-3.5" />
                              <span className="text-sm font-bold">{service.price} ر.س</span>
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Timer className="w-3.5 h-3.5" />
                              <span className="text-xs">{service.duration} دقيقة</span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Date picker */}
                <div>
                  <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-emerald-600" />
                    تاريخ الموعد
                  </h3>
                  <Input
                    type="date"
                    min={today}
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value)
                      setSelectedTime('')
                    }}
                    className="max-w-xs bg-white dark:bg-gray-800"
                  />
                </div>

                {/* Time slots */}
                {selectedDate && (
                  <div>
                    <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      الوقت المتاح
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
                      {TIME_SLOTS.map((time) => (
                        <button
                          key={time}
                          onClick={() => setSelectedTime(time)}
                          className={`py-2.5 px-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                            selectedTime === time
                              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/30 scale-105'
                              : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-foreground hover:border-emerald-400 hover:text-emerald-600 dark:hover:border-emerald-600 dark:hover:text-emerald-400'
                          }`}
                        >
                          {formatTimeArabic(time)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Patient info + confirmation */}
            {step === 2 && (
              <div className="space-y-6 animate-in fade-in-0 duration-300">
                <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
                  <User className="w-5 h-5 text-emerald-600" />
                  بيانات المريض والتأكيد
                </h2>

                {/* Summary */}
                <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-xl p-5 border border-emerald-200 dark:border-emerald-800">
                  <h3 className="font-semibold text-sm text-emerald-700 dark:text-emerald-400 mb-3">ملخص الحجز</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-emerald-500" />
                      <span className="text-muted-foreground">العيادة:</span>
                      <span className="font-medium">{selectedClinic?.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-emerald-500" />
                      <span className="text-muted-foreground">الخدمة:</span>
                      <span className="font-medium">{selectedService?.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-emerald-500" />
                      <span className="text-muted-foreground">السعر:</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">{selectedService?.price} ر.س</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-emerald-500" />
                      <span className="text-muted-foreground">التاريخ:</span>
                      <span className="font-medium">{selectedDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-500" />
                      <span className="text-muted-foreground">الوقت:</span>
                      <span className="font-medium">{selectedTime ? formatTimeArabic(selectedTime) : ''}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Timer className="w-4 h-4 text-emerald-500" />
                      <span className="text-muted-foreground">المدة:</span>
                      <span className="font-medium">{selectedService?.duration} دقيقة</span>
                    </div>
                  </div>
                </div>

                {/* Patient form */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="patientName" className="flex items-center gap-1.5">
                      <User className="w-4 h-4 text-emerald-600" />
                      اسم المريض <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="patientName"
                      placeholder="أدخل اسمك الكامل"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="bg-white dark:bg-gray-800"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="patientPhone" className="flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-emerald-600" />
                      رقم الهاتف <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="patientPhone"
                      placeholder="05XXXXXXXX"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      dir="ltr"
                      className="bg-white dark:bg-gray-800"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="patientEmail" className="flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-emerald-600" />
                      البريد الإلكتروني <span className="text-muted-foreground text-xs">(اختياري)</span>
                    </Label>
                    <Input
                      id="patientEmail"
                      type="email"
                      placeholder="example@email.com"
                      value={patientEmail}
                      onChange={(e) => setPatientEmail(e.target.value)}
                      dir="ltr"
                      className="bg-white dark:bg-gray-800"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              {step > 0 ? (
                <Button
                  variant="outline"
                  onClick={goBack}
                  className="gap-2"
                >
                  <ChevronRight className="w-4 h-4" />
                  السابق
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => navigate('dashboard')}
                  className="text-muted-foreground"
                >
                  إلغاء
                </Button>
              )}
              <Button
                onClick={goNext}
                disabled={!canGoNext() || bookingMutation.isPending}
                className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg"
              >
                {bookingMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    جاري الحجز...
                  </>
                ) : step === 2 ? (
                  <>
                    تأكيد الحجز
                    <CheckCircle2 className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    التالي
                    <ChevronLeft className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center py-6 text-xs text-muted-foreground">
          <div className="flex items-center justify-center gap-2">
            <div className="w-5 h-5 rounded bg-emerald-500 flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
                <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
              </svg>
            </div>
            <span className="font-medium">DCMS</span>
            <span className="text-muted-foreground/50">|</span>
            <span>نظام إدارة عيادات الأسنان</span>
          </div>
        </div>
      </div>
    </div>
  )
}
