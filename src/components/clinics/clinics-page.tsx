'use client'

import { useState } from 'react'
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
import { Plus, Building2, Phone, Mail, MapPin, Edit, Archive, ArchiveRestore, Eye, Users } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function ClinicsPage() {
  const { token, user, currentClinicId } = useAuthStore()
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

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : filteredClinics.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد عيادات</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClinics.map((clinic: any, index: number) => (
            <Card
              key={clinic.id}
              className={`hover:shadow-md transition-all duration-300 border-r-4 animate-fade-in-up ${clinic.isActive ? 'border-r-emerald-500' : 'border-r-gray-400'}`}
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{clinic.name}</h3>
                      {clinic.nameEn && (
                        <p className="text-xs text-muted-foreground" dir="ltr">{clinic.nameEn}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 gap-1">
                      <Users className="w-3 h-3" />
                      {clinic._count?.patients ?? clinic.patients?.length ?? 0}
                    </Badge>
                    <Badge variant={clinic.isActive ? 'default' : 'secondary'} className={clinic.isActive ? 'bg-emerald-100 text-emerald-700' : ''}>
                      {clinic.isActive ? 'نشطة' : 'مؤرشفة'}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-muted-foreground">
                  {clinic.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{clinic.address}</span>
                    </div>
                  )}
                  {clinic.phone && (
                    <div className="flex items-center gap-2" dir="ltr">
                      <Phone className="w-3.5 h-3.5" />
                      <span className="text-right" dir="rtl">{clinic.phone}</span>
                    </div>
                  )}
                  {clinic.email && (
                    <div className="flex items-center gap-2" dir="ltr">
                      <Mail className="w-3.5 h-3.5" />
                      <span className="text-right" dir="rtl">{clinic.email}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-4 pt-3 border-t">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs gap-1"
                    onClick={() => toast({ title: `عرض تفاصيل ${clinic.name}` })}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    عرض
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={() => {
                      setEditingClinic(clinic)
                      setShowForm(true)
                    }}
                  >
                    <Edit className="w-3.5 h-3.5 ml-1" />
                    تعديل
                  </Button>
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
          ))}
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

  // Reset form when clinic changes
  useState(() => {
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
  })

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
