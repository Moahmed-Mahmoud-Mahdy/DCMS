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
  Stethoscope,
  Plus,
  Edit,
  ToggleLeft,
  ToggleRight,
  Building2,
  Eye,
  Users,
  UserCheck,
  Calculator,
  Award,
  Search,
  Mail,
  Phone,
  CreditCard,
  Activity,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

// Stat Card Component
function StatCard({
  title,
  value,
  icon: Icon,
  gradient,
}: {
  title: string
  value: number | string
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

export function DoctorsPage() {
  const { token } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<any>(null)
  const [showClinics, setShowClinics] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const { data: doctors, isLoading } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      const res = await fetch('/api/doctors', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('فشل تحميل الأطباء')
      return res.json() as Promise<any[]>
    },
  })

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/doctors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء الطبيب')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctors'] })
      setShowForm(false)
      setEditingDoctor(null)
      toast({ title: 'تم إنشاء حساب الطبيب بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await fetch(`/api/doctors/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الطبيب')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctors'] })
      setShowForm(false)
      setEditingDoctor(null)
      toast({ title: 'تم تحديث بيانات الطبيب بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/doctors/${id}`, {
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
      queryClient.invalidateQueries({ queryKey: ['doctors'] })
      toast({ title: 'تم تحديث حالة الطبيب' })
    },
  })

  // Compute stats
  const stats = useMemo(() => {
    if (!doctors) return { total: 0, active: 0, avgClinics: 0, withLicense: 0 }
    const total = doctors.length
    const active = doctors.filter((d: any) => d.user?.isActive).length
    const totalClinics = doctors.reduce((sum: number, d: any) => sum + (d.clinics?.length || 0), 0)
    const avgClinics = total > 0 ? (totalClinics / total).toFixed(1) : '0'
    const withLicense = doctors.filter((d: any) => d.licenseNo).length
    return { total, active, avgClinics, withLicense }
  }, [doctors])

  // Filter doctors by search
  const filteredDoctors = useMemo(() => {
    if (!doctors) return []
    if (!searchQuery.trim()) return doctors
    const q = searchQuery.trim().toLowerCase()
    return doctors.filter(
      (d: any) =>
        d.user?.name?.toLowerCase().includes(q) ||
        d.specialty?.toLowerCase().includes(q) ||
        d.user?.email?.toLowerCase().includes(q)
    )
  }, [doctors, searchQuery])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-emerald-600" />
            إدارة الأطباء
          </h2>
          <p className="text-sm text-muted-foreground mt-1">إدارة بيانات الأطباء وتخصصاتهم وعياداتهم</p>
        </div>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700 shadow-sm"
          onClick={() => {
            setEditingDoctor(null)
            setShowForm(true)
          }}
        >
          <Plus className="w-4 h-4 ml-1" />
          إضافة طبيب
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي الأطباء"
          value={stats.total}
          icon={Users}
          gradient="from-emerald-500 to-emerald-600"
        />
        <StatCard
          title="أطباء نشطون"
          value={stats.active}
          icon={UserCheck}
          gradient="from-green-500 to-green-600"
        />
        <StatCard
          title="متوسط العيادات/طبيب"
          value={stats.avgClinics}
          icon={Calculator}
          gradient="from-teal-500 to-teal-600"
        />
        <StatCard
          title="حاصلون على رخصة"
          value={stats.withLicense}
          icon={Award}
          gradient="from-amber-500 to-amber-600"
        />
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="بحث بالاسم أو التخصص..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pr-9"
        />
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        /* Better Empty State */
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
              <Stethoscope className="w-10 h-10 text-emerald-400" />
            </div>
            <h3 className="text-lg font-semibold mb-1">
              {searchQuery ? 'لا توجد نتائج' : 'لا يوجد أطباء بعد'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
              {searchQuery
                ? `لم يتم العثور على أطباء مطابقين لـ "${searchQuery}"`
                : 'ابدأ بإضافة أول طبيب إلى النظام'}
            </p>
            {!searchQuery && (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => {
                  setEditingDoctor(null)
                  setShowForm(true)
                }}
              >
                <Plus className="w-4 h-4 ml-1" />
                إضافة أول طبيب
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        /* Card-Based Layout */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDoctors.map((doc: any, index: number) => (
            <Card
              key={doc.id}
              className="overflow-hidden hover:shadow-lg transition-all duration-300 hover:border-emerald-200 dark:hover:border-emerald-800 group"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              {/* Gradient Header */}
              <div className="bg-gradient-to-l from-emerald-500 via-emerald-600 to-teal-600 p-4">
                <div className="flex items-center gap-3">
                  {/* Large Avatar Circle */}
                  <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-xl border-2 border-white/30 shrink-0">
                    {doc.user?.name?.charAt(0) || 'ط'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white text-lg truncate">
                      {doc.user?.name?.startsWith('د.') ? doc.user.name : `د. ${doc.user?.name || '-'}`}
                    </h3>
                    {doc.specialty && (
                      <Badge className="bg-white/20 text-white border-0 text-xs mt-0.5 hover:bg-white/30">
                        {doc.specialty}
                      </Badge>
                    )}
                  </div>
                  {/* Status Badge */}
                  <Badge
                    className={`shrink-0 text-xs ${
                      doc.user?.isActive
                        ? 'bg-green-400/30 text-green-100 border-green-400/40'
                        : 'bg-red-400/30 text-red-100 border-red-400/40'
                    } border`}
                  >
                    <Activity className="w-3 h-3 ml-1" />
                    {doc.user?.isActive ? 'نشط' : 'غير نشط'}
                  </Badge>
                </div>
              </div>

              <CardContent className="p-4 space-y-3">
                {/* License Number */}
                {doc.licenseNo && (
                  <div className="flex items-center gap-2 text-sm">
                    <CreditCard className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-muted-foreground">رقم الرخصة:</span>
                    <span className="font-medium" dir="ltr">{doc.licenseNo}</span>
                  </div>
                )}

                {/* Email */}
                {doc.user?.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="text-muted-foreground truncate" dir="ltr">{doc.user.email}</span>
                  </div>
                )}

                {/* Phone */}
                {doc.user?.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-teal-500 shrink-0" />
                    <span className="text-muted-foreground" dir="ltr">{doc.user.phone}</span>
                  </div>
                )}

                {/* Number of Clinics */}
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="text-muted-foreground">العيادات:</span>
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                    {doc.clinics?.length || 0} عيادة
                  </Badge>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-3 border-t border-border/50">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-400 dark:hover:border-emerald-800"
                    onClick={() => setShowClinics(showClinics === doc.id ? null : doc.id)}
                  >
                    <Eye className="w-3.5 h-3.5 ml-1" />
                    العيادات
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400 dark:hover:border-blue-800"
                    onClick={() => {
                      setEditingDoctor(doc)
                      setShowForm(true)
                    }}
                  >
                    <Edit className="w-3.5 h-3.5 ml-1" />
                    تعديل
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className={`text-xs ${
                      doc.user?.isActive
                        ? 'hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-900/30 dark:hover:text-red-400 dark:hover:border-red-800'
                        : 'hover:bg-green-50 hover:text-green-700 hover:border-green-200 dark:hover:bg-green-900/30 dark:hover:text-green-400 dark:hover:border-green-800'
                    }`}
                    onClick={() =>
                      toggleActiveMutation.mutate({ id: doc.id, isActive: !doc.user?.isActive })
                    }
                  >
                    {doc.user?.isActive ? (
                      <ToggleRight className="w-3.5 h-3.5 ml-1 text-red-500" />
                    ) : (
                      <ToggleLeft className="w-3.5 h-3.5 ml-1 text-green-500" />
                    )}
                    {doc.user?.isActive ? 'تعطيل' : 'تفعيل'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Add Doctor Card */}
          <Card
            className="border-2 border-dashed border-emerald-300 dark:border-emerald-800 hover:border-emerald-500 dark:hover:border-emerald-600 transition-all duration-300 cursor-pointer hover:shadow-md group"
            onClick={() => {
              setEditingDoctor(null)
              setShowForm(true)
            }}
          >
            <CardContent className="flex flex-col items-center justify-center py-16 text-emerald-500 dark:text-emerald-400">
              <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-4 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/40 transition-colors">
                <Plus className="w-8 h-8" />
              </div>
              <p className="font-semibold text-base">إضافة طبيب جديد</p>
              <p className="text-xs text-muted-foreground mt-1">انقر لإضافة طبيب للنظام</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Clinics Dialog */}
      {showClinics && (
        <Dialog open={!!showClinics} onOpenChange={(open) => !open && setShowClinics(null)}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" />
                عيادات الطبيب
              </DialogTitle>
              <DialogDescription className="sr-only">قائمة عيادات الطبيب</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {doctors?.find((d: any) => d.id === showClinics)?.clinics?.length ? (
                doctors.find((d: any) => d.id === showClinics).clinics.map((clinic: any) => (
                  <div
                    key={clinic.id}
                    className="flex items-center gap-3 p-3 rounded-lg border hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{clinic.name}</p>
                      {clinic.nameEn && (
                        <p className="text-xs text-muted-foreground" dir="ltr">{clinic.nameEn}</p>
                      )}
                    </div>
                    <Badge
                      variant={clinic.isActive ? 'default' : 'secondary'}
                      className={`mr-auto ${
                        clinic.isActive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : ''
                      }`}
                    >
                      {clinic.isActive ? 'نشطة' : 'مؤرشفة'}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Building2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-muted-foreground">لا توجد عيادات مسجلة لهذا الطبيب</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Doctor Form Dialog */}
      <DoctorFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open)
          if (!open) setEditingDoctor(null)
        }}
        doctor={editingDoctor}
        onSubmit={(data) => {
          if (editingDoctor) {
            updateMutation.mutate({ id: editingDoctor.id, data })
          } else {
            createMutation.mutate(data)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}

function DoctorFormDialog({
  open,
  onOpenChange,
  doctor,
  onSubmit,
  isPending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  doctor: any
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialty: '',
    licenseNo: '',
  })

  const [prevDoctor, setPrevDoctor] = useState(doctor)
  const [prevOpen, setPrevOpen] = useState(open)
  if (doctor !== prevDoctor || (open && !prevOpen)) {
    setPrevDoctor(doctor)
    setPrevOpen(open)
    if (doctor) {
      setForm({
        name: doctor.user?.name || '',
        email: doctor.user?.email || '',
        password: '',
        phone: doctor.user?.phone || '',
        specialty: doctor.specialty || '',
        licenseNo: doctor.licenseNo || '',
      })
    } else {
      setForm({ name: '', email: '', password: '', phone: '', specialty: '', licenseNo: '' })
    }
  }
  if (!open && prevOpen) {
    setPrevOpen(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return
    if (!doctor && !form.password) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-emerald-600" />
            {doctor ? 'تعديل بيانات الطبيب' : 'إضافة طبيب جديد'}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {doctor ? 'نموذج تعديل بيانات الطبيب' : 'نموذج إضافة طبيب جديد'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>الاسم *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="أحمد محمد"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>رقم الهاتف</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="01XXXXXXXXX"
              dir="ltr"
            />
          </div>
          <div className="space-y-2">
            <Label>البريد الإلكتروني *</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              dir="ltr"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>{doctor ? 'كلمة المرور (اتركها فارغة للإبقاء)' : 'كلمة المرور *'}</Label>
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              dir="ltr"
              required={!doctor}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>التخصص</Label>
              <Input
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                placeholder="مثال: تقويم أسنان"
              />
            </div>
            <div className="space-y-2">
              <Label>رقم الرخصة</Label>
              <Input
                value={form.licenseNo}
                onChange={(e) => setForm({ ...form, licenseNo: e.target.value })}
                placeholder="رقم الترخيص"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : doctor ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
