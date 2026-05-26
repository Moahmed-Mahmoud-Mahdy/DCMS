'use client'

import { useState } from 'react'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Stethoscope,
  Plus,
  Edit,
  ToggleLeft,
  ToggleRight,
  Building2,
  Eye,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function DoctorsPage() {
  const { token } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<any>(null)
  const [showClinics, setShowClinics] = useState<string | null>(null)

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">إدارة الأطباء</h2>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700"
          onClick={() => {
            setEditingDoctor(null)
            setShowForm(true)
          }}
        >
          <Plus className="w-4 h-4 ml-1" />
          إضافة طبيب
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !doctors || doctors.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Stethoscope className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا يوجد أطباء</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الاسم</TableHead>
                  <TableHead>البريد الإلكتروني</TableHead>
                  <TableHead>التخصص</TableHead>
                  <TableHead>رقم الرخصة</TableHead>
                  <TableHead>العيادات</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctors.map((doc: any) => (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm">
                          {doc.user?.name?.charAt(0) || 'ط'}
                        </div>
                        {doc.user?.name || '-'}
                      </div>
                    </TableCell>
                    <TableCell dir="ltr" className="text-right">{doc.user?.email || '-'}</TableCell>
                    <TableCell>{doc.specialty || '-'}</TableCell>
                    <TableCell>{doc.licenseNo || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{doc.clinics?.length || 0} عيادة</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={doc.user?.isActive ? 'default' : 'secondary'} className={doc.user?.isActive ? 'bg-emerald-100 text-emerald-700' : ''}>
                        {doc.user?.isActive ? 'نشط' : 'غير نشط'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setShowClinics(showClinics === doc.id ? null : doc.id)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditingDoctor(doc)
                            setShowForm(true)
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            toggleActiveMutation.mutate({ id: doc.id, isActive: !doc.user?.isActive })
                          }
                        >
                          {doc.user?.isActive ? (
                            <ToggleRight className="w-4 h-4 text-red-500" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-green-500" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Clinics Dialog */}
      {showClinics && (
        <Dialog open={!!showClinics} onOpenChange={(open) => !open && setShowClinics(null)}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle>عيادات الطبيب</DialogTitle>
              <DialogDescription className="sr-only">قائمة عيادات الطبيب</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {doctors?.find((d: any) => d.id === showClinics)?.clinics?.length ? (
                doctors.find((d: any) => d.id === showClinics).clinics.map((clinic: any) => (
                  <div key={clinic.id} className="flex items-center gap-3 p-3 rounded-lg border">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{clinic.name}</p>
                      {clinic.nameEn && <p className="text-xs text-muted-foreground" dir="ltr">{clinic.nameEn}</p>}
                    </div>
                    <Badge variant={clinic.isActive ? 'default' : 'secondary'} className="mr-auto">
                      {clinic.isActive ? 'نشطة' : 'مؤرشفة'}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-6">لا توجد عيادات</p>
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
    specialty: '',
    licenseNo: '',
  })

  const prevDoctor = useState(doctor)[0]
  if (doctor !== prevDoctor) {
    if (doctor) {
      setForm({
        name: doctor.user?.name || '',
        email: doctor.user?.email || '',
        password: '',
        specialty: doctor.specialty || '',
        licenseNo: doctor.licenseNo || '',
      })
    } else {
      setForm({ name: '', email: '', password: '', specialty: '', licenseNo: '' })
    }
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
          <DialogTitle>{doctor ? 'تعديل بيانات الطبيب' : 'إضافة طبيب جديد'}</DialogTitle>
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
              required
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
