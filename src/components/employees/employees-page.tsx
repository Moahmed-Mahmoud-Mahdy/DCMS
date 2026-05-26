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
  UserCog,
  Plus,
  Edit,
  ToggleLeft,
  ToggleRight,
  Building2,
  Search,
  Users,
  CheckCircle,
  DollarSign,
  Stethoscope,
  Calendar,
  Phone,
  Percent,
  Star,
  Crown,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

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

// Role badge colors
const ROLE_COLORS: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
  SUPER_ADMIN: { bg: 'bg-purple-100', text: 'text-purple-700', darkBg: 'dark:bg-purple-900/30', darkText: 'dark:text-purple-400' },
  DOCTOR: { bg: 'bg-emerald-100', text: 'text-emerald-700', darkBg: 'dark:bg-emerald-900/30', darkText: 'dark:text-emerald-400' },
  EMPLOYEE: { bg: 'bg-sky-100', text: 'text-sky-700', darkBg: 'dark:bg-sky-900/30', darkText: 'dark:text-sky-400' },
}

// Avatar gradient by role
const AVATAR_GRADIENTS: Record<string, string> = {
  SUPER_ADMIN: 'from-purple-400 to-purple-600',
  DOCTOR: 'from-emerald-400 to-emerald-600',
  EMPLOYEE: 'from-sky-400 to-sky-600',
}

function getRoleColor(role: string) {
  return ROLE_COLORS[role] || ROLE_COLORS.EMPLOYEE
}

function getAvatarGradient(role: string) {
  return AVATAR_GRADIENTS[role] || AVATAR_GRADIENTS.EMPLOYEE
}

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدير النظام',
  DOCTOR: 'طبيب',
  EMPLOYEE: 'موظف',
}

export function EmployeesPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<any>(null)
  const [search, setSearch] = useState('')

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

  // Fetch performance data
  const { data: performanceData } = useQuery({
    queryKey: ['employees-performance', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/employees/performance?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<{
        employeeId: string
        completedAppointments: number
        totalAppointments: number
        totalRevenue: number
        completionRate: number
        rating: number
      }[]>
    },
    enabled: !!currentClinicId,
  })

  // Build performance map
  const performanceMap = useMemo(() => {
    const map: Record<string, {
      completedAppointments: number
      totalAppointments: number
      totalRevenue: number
      completionRate: number
      rating: number
    }> = {}
    for (const p of (performanceData || [])) {
      map[p.employeeId] = p
    }
    return map
  }, [performanceData])

  // Find top performer (highest completion rate with at least 1 appointment)
  const topPerformerId = useMemo(() => {
    let topId: string | null = null
    let topRate = 0
    for (const p of (performanceData || [])) {
      if (p.totalAppointments > 0 && p.completionRate > topRate) {
        topRate = p.completionRate
        topId = p.employeeId
      }
    }
    return topId
  }, [performanceData])

  // Compute stats
  const stats = useMemo(() => {
    const all = employees || []
    const active = all.filter((e: any) => e.isActive)
    const doctors = all.filter((e: any) => e.user?.role === 'DOCTOR')
    const totalSalary = all.reduce((sum: number, e: any) => sum + (e.salary || 0), 0)
    const avgSalary = all.length > 0 ? Math.round(totalSalary / all.length) : 0
    return {
      total: all.length,
      active: active.length,
      doctors: doctors.length,
      avgSalary,
    }
  }, [employees])

  // Filter employees by search
  const filteredEmployees = useMemo(() => {
    const all = employees || []
    if (!search.trim()) return all
    const q = search.trim().toLowerCase()
    return all.filter(
      (e: any) =>
        (e.user?.name || e.name || '').toLowerCase().includes(q) ||
        (e.user?.email || '').toLowerCase().includes(q)
    )
  }, [employees, search])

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
      queryClient.invalidateQueries({ queryKey: ['employees-performance'] })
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
      queryClient.invalidateQueries({ queryKey: ['employees-performance'] })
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
      ) : (
        <>
          {/* Statistics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="إجمالي الموظفين"
              value={stats.total}
              icon={Users}
              gradient="from-emerald-500 to-emerald-600"
            />
            <StatCard
              title="الموظفين النشطين"
              value={stats.active}
              icon={CheckCircle}
              gradient="from-teal-500 to-teal-600"
            />
            <StatCard
              title="عدد الأطباء"
              value={stats.doctors}
              icon={Stethoscope}
              gradient="from-green-500 to-green-600"
            />
            <StatCard
              title="متوسط الراتب"
              value={`${stats.avgSalary.toLocaleString()} ج.م`}
              icon={DollarSign}
              gradient="from-cyan-500 to-cyan-600"
            />
          </div>

          {/* Search */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم أو البريد..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-9"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-48 rounded-xl" />
              ))}
            </div>
          ) : filteredEmployees.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="py-16 text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
                  <UserCog className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-lg font-semibold mb-1">
                  {search ? 'لا توجد نتائج' : 'لا يوجد موظفين بعد'}
                </h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  {search
                    ? `لم يتم العثور على موظفين مطابقين لـ "${search}"`
                    : 'ابدأ بإضافة أول موظف إلى العيادة'}
                </p>
                {!search && (
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => {
                      setEditingEmployee(null)
                      setShowForm(true)
                    }}
                  >
                    <Plus className="w-4 h-4 ml-1" />
                    إضافة أول موظف
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredEmployees.map((emp: any, index: number) => {
                const role = emp.user?.role || 'EMPLOYEE'
                const roleColor = getRoleColor(role)
                const avatarGradient = getAvatarGradient(role)
                const empName = emp.user?.name || emp.name || 'م'
                const perf = performanceMap[emp.id]
                const isTopPerformer = emp.id === topPerformerId
                return (
                  <Card
                    key={emp.id}
                    className={`
                      hover:shadow-lg transition-all duration-300 overflow-hidden animate-fade-in-up group
                      ${isTopPerformer
                        ? 'ring-2 ring-amber-400 dark:ring-amber-600 border-amber-200 dark:border-amber-800'
                        : ''
                      }
                      ${emp.isActive
                        ? 'hover:border-emerald-200 dark:hover:border-emerald-800'
                        : 'opacity-75'
                      }
                    `}
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    {/* Gradient Top Strip */}
                    <div className={`h-1.5 bg-gradient-to-l ${isTopPerformer ? 'from-amber-400 via-yellow-400 to-amber-500' : avatarGradient}`} />
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          {/* Gradient Avatar */}
                          <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white font-bold text-sm shadow-sm`}>
                            {empName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-semibold">{empName}</h3>
                              {isTopPerformer && (
                                <Badge className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 gap-0.5 px-1.5 py-0">
                                  <Crown className="w-3 h-3" />
                                  أفضل أداء
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground" dir="ltr">{emp.user?.email}</p>
                          </div>
                        </div>
                        <Badge
                          variant={emp.isActive ? 'default' : 'secondary'}
                          className={emp.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : ''}
                        >
                          {emp.isActive ? 'نشط' : 'غير نشط'}
                        </Badge>
                      </div>

                      {/* Role Badge */}
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`${roleColor.bg} ${roleColor.text} ${roleColor.darkBg} ${roleColor.darkText} text-xs gap-1`}>
                          {role === 'DOCTOR' && <Stethoscope className="w-3 h-3" />}
                          {role === 'SUPER_ADMIN' && <UserCog className="w-3 h-3" />}
                          {emp.role?.name || roleLabels[role] || 'موظف'}
                        </Badge>
                      </div>

                      <div className="space-y-1.5 text-sm text-muted-foreground">
                        {emp.user?.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            <span dir="ltr" className="text-right">{emp.user.phone}</span>
                          </div>
                        )}
                        {emp.salary > 0 && (
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                            <span>{emp.salary.toLocaleString()} ج.م</span>
                          </div>
                        )}
                        {emp.commission > 0 && (
                          <div className="flex items-center gap-2">
                            <Percent className="w-3.5 h-3.5 shrink-0 text-teal-500" />
                            <span>عمولة: {emp.commission}%</span>
                          </div>
                        )}
                        {emp.hireDate && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 shrink-0 text-green-500" />
                            <span>تاريخ التعيين: {new Date(emp.hireDate).toLocaleDateString('ar')}</span>
                          </div>
                        )}
                      </div>

                      {/* Performance Stats Pills */}
                      {perf && perf.totalAppointments > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t">
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-medium">
                            <CheckCircle className="w-3 h-3" />
                            {perf.completedAppointments} مكتمل
                          </div>
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400 text-[10px] font-medium">
                            <DollarSign className="w-3 h-3" />
                            {perf.totalRevenue.toLocaleString()} ج.م
                          </div>
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-[10px] font-medium">
                            <Star className="w-3 h-3" />
                            {perf.rating}/5
                          </div>
                        </div>
                      )}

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
                )
              })}
            </div>
          )}
        </>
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

  const [prevEmployee, setPrevEmployee] = useState(employee)
  const [prevOpen, setPrevOpen] = useState(open)
  if (employee !== prevEmployee || (open && !prevOpen)) {
    setPrevEmployee(employee)
    setPrevOpen(open)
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
  if (!open && prevOpen) {
    setPrevOpen(false)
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
