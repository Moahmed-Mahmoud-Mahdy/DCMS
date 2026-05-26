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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { UserCog, Plus, Edit, ToggleLeft, ToggleRight, Building2 } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function EmployeesPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<any>(null)

  const { data: employees, isLoading } = useQuery({
    queryKey: ['employees', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/employees?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load employees')
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (empData: any) => {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...empData, clinicId: currentClinicId }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء الموظف')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      setShowForm(false)
      setEditingEmployee(null)
      toast({ title: 'تم إضافة الموظف بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data: empData }: { id: string; data: any }) => {
      const res = await fetch(`/api/employees/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(empData),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الموظف')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      setShowForm(false)
      setEditingEmployee(null)
      toast({ title: 'تم تحديث الموظف بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/employees/${id}`, {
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
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      toast({ title: 'تم تحديث الحالة' })
    },
  })

  const roleLabels: Record<string, string> = {
    SUPER_ADMIN: 'مدير النظام',
    DOCTOR: 'طبيب',
    EMPLOYEE: 'موظف',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">الموظفين</h2>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700"
          onClick={() => {
            setEditingEmployee(null)
            setShowForm(true)
          }}
        >
          <Plus className="w-4 h-4 ml-1" />
          إضافة موظف
        </Button>
      </div>

      {!currentClinicId ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">الرجاء اختيار عيادة من القائمة أعلاه</p>
            <p className="text-sm mt-1">يجب تحديد عيادة لعرض بيانات الموظفين</p>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : !employees || employees.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <UserCog className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا يوجد موظفين</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((emp: any) => (
            <Card key={emp.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
                      {(emp.user?.name || emp.name || 'م').charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-semibold">{emp.user?.name || emp.name}</h3>
                      <p className="text-sm text-muted-foreground">{emp.user?.email}</p>
                    </div>
                  </div>
                  <Badge variant={emp.isActive ? 'default' : 'secondary'} className={emp.isActive ? 'bg-emerald-100 text-emerald-700' : ''}>
                    {emp.isActive ? 'نشط' : 'غير نشط'}
                  </Badge>
                </div>

                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>الدور: {emp.role?.name || roleLabels[emp.user?.role] || 'موظف'}</p>
                  {emp.user?.phone && <p>الهاتف: {emp.user.phone}</p>}
                  {emp.salary > 0 && <p>الراتب: {emp.salary.toLocaleString()} ر.س</p>}
                </div>

                <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={() => {
                      setEditingEmployee(emp)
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
                      toggleActiveMutation.mutate({ id: emp.id, isActive: !emp.isActive })
                    }
                  >
                    {emp.isActive ? (
                      <>
                        <ToggleRight className="w-3.5 h-3.5 ml-1 text-red-500" />
                        تعطيل
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-3.5 h-3.5 ml-1 text-green-500" />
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

      <EmployeeFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open)
          if (!open) setEditingEmployee(null)
        }}
        employee={editingEmployee}
        onSubmit={(empData) => {
          if (editingEmployee) {
            updateMutation.mutate({ id: editingEmployee.id, data: empData })
          } else {
            createMutation.mutate(empData)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}

function EmployeeFormDialog({
  open,
  onOpenChange,
  employee,
  onSubmit,
  isPending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: any
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const { token, currentClinicId } = useAuthStore()
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    roleId: '',
    salary: 0,
    commission: 0,
    hireDate: '',
  })

  const prevEmployee = useState(employee)[0]
  if (employee !== prevEmployee) {
    if (employee) {
      setForm({
        name: employee.user?.name || employee.name || '',
        email: employee.user?.email || employee.email || '',
        phone: employee.user?.phone || employee.phone || '',
        password: '',
        roleId: employee.roleId || '',
        salary: employee.salary || 0,
        commission: employee.commission || 0,
        hireDate: employee.hireDate ? new Date(employee.hireDate).toISOString().split('T')[0] : '',
      })
    } else {
      setForm({ name: '', email: '', phone: '', password: '', roleId: '', salary: 0, commission: 0, hireDate: '' })
    }
  }

  const { data: roles } = useQuery({
    queryKey: ['roles-list', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/roles?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return
    if (!employee && !form.password) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>{employee ? 'تعديل الموظف' : 'إضافة موظف جديد'}</DialogTitle>
          <DialogDescription className="sr-only">
            {employee ? 'نموذج تعديل بيانات الموظف' : 'نموذج إضافة موظف جديد'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <Label>الهاتف</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>{employee ? 'كلمة المرور (اتركها فارغة للإبقاء)' : 'كلمة المرور *'}</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                dir="ltr"
                required={!employee}
              />
            </div>
            <div className="space-y-2">
              <Label>الدور</Label>
              <Select value={form.roleId} onValueChange={(v) => setForm({ ...form, roleId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الدور" />
                </SelectTrigger>
                <SelectContent>
                  {(roles || []).map((r: any) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الراتب</Label>
              <Input
                type="number"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: parseFloat(e.target.value) || 0 })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>العمولة</Label>
              <Input
                type="number"
                value={form.commission}
                onChange={(e) => setForm({ ...form, commission: parseFloat(e.target.value) || 0 })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>تاريخ التعيين</Label>
              <Input
                type="date"
                value={form.hireDate}
                onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                dir="ltr"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : employee ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
