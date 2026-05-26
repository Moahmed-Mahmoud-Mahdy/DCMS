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
import { Switch } from '@/components/ui/switch'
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
import {
  Shield,
  Plus,
  Search,
  Users,
  Stethoscope,
  UserCog,
  Crown,
  Pencil,
  Mail,
  Phone,
  Building2,
  Activity,
  UserCheck,
  UserX,
  ToggleLeft,
  ToggleRight,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'

// ── Role Config ──────────────────────────────────────────────────────
const roleConfig: Record<string, { label: string; gradient: string; icon: React.ElementType; badgeClass: string }> = {
  SUPER_ADMIN: {
    label: 'مدير النظام',
    gradient: 'from-purple-500 to-purple-600',
    icon: Crown,
    badgeClass: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  },
  DOCTOR: {
    label: 'طبيب',
    gradient: 'from-emerald-500 to-emerald-600',
    icon: Stethoscope,
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  EMPLOYEE: {
    label: 'موظف',
    gradient: 'from-sky-500 to-sky-600',
    icon: UserCog,
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  },
}

// ── Stat Card ────────────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, gradient }: {
  title: string; value: number | string; icon: React.ElementType; gradient: string
}) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.01]">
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

// ── Main Component ───────────────────────────────────────────────────
export function UsersPage() {
  const { token } = useAuthStore()
  const queryClient = useQueryClient()
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  // Fetch all users
  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('فشل تحميل المستخدمين')
      return res.json() as Promise<{ users: any[] }>
    },
  })

  // Fetch all clinics for add user dialog
  const { data: clinicsData } = useQuery({
    queryKey: ['users-clinics'],
    queryFn: async () => {
      const res = await fetch('/api/clinics?all=true', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data) ? data : (data.clinics || [])
    },
  })

  const users = data?.users || []
  const clinics = clinicsData || []

  // Toggle active mutation
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الحالة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('تم تحديث حالة المستخدم')
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  // ── Computed stats ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = users.length
    const admins = users.filter((u: any) => u.role === 'SUPER_ADMIN').length
    const doctors = users.filter((u: any) => u.role === 'DOCTOR').length
    const employees = users.filter((u: any) => u.role === 'EMPLOYEE').length
    return { total, admins, doctors, employees }
  }, [users])

  // ── Filtered users ─────────────────────────────────────────────────
  const filteredUsers = useMemo(() => {
    let result = users

    // Search
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        (u: any) =>
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q)
      )
    }

    // Role filter
    if (roleFilter !== 'all') {
      result = result.filter((u: any) => u.role === roleFilter)
    }

    // Status filter
    if (statusFilter === 'active') {
      result = result.filter((u: any) => u.isActive)
    } else if (statusFilter === 'inactive') {
      result = result.filter((u: any) => !u.isActive)
    }

    return result
  }, [users, search, roleFilter, statusFilter])

  // ── Get clinic name for user ───────────────────────────────────────
  const getClinicName = (user: any): string => {
    if (user.employee?.clinic?.name) return user.employee.clinic.name
    if (user.doctor?.clinics?.length) return user.doctor.clinics.map((c: any) => c.name).join('، ')
    if (user.role === 'SUPER_ADMIN') return 'جميع العيادات'
    return '-'
  }

  // ── Get last login info ────────────────────────────────────────────
  const getLastLogin = (user: any): string => {
    if (!user.createdAt) return '-'
    return new Date(user.createdAt).toLocaleDateString('ar', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const handleEdit = (user: any) => {
    setEditingUser(user)
    setShowEditDialog(true)
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-600" />
            إدارة المستخدمين
          </h2>
          <p className="text-sm text-muted-foreground mt-1">إدارة حسابات المستخدمين وأدوارهم وصلاحياتهم</p>
        </div>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700 shadow-sm"
          onClick={() => setShowAddDialog(true)}
        >
          <Plus className="w-4 h-4 ml-1" />
          إضافة مستخدم
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي المستخدمين"
          value={stats.total}
          icon={Users}
          gradient="from-emerald-500 to-emerald-600"
        />
        <StatCard
          title="مدراء"
          value={stats.admins}
          icon={Crown}
          gradient="from-purple-500 to-purple-600"
        />
        <StatCard
          title="أطباء"
          value={stats.doctors}
          icon={Stethoscope}
          gradient="from-teal-500 to-teal-600"
        />
        <StatCard
          title="موظفين"
          value={stats.employees}
          icon={UserCog}
          gradient="from-sky-500 to-sky-600"
        />
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو البريد..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pr-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="الدور" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الأدوار</SelectItem>
            <SelectItem value="SUPER_ADMIN">مدير النظام</SelectItem>
            <SelectItem value="DOCTOR">طبيب</SelectItem>
            <SelectItem value="EMPLOYEE">موظف</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="الحالة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الحالات</SelectItem>
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="inactive">غير نشط</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        /* Empty State */
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/20 flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-emerald-500 dark:text-emerald-400" />
            </div>
            <p className="text-lg font-medium text-muted-foreground">
              {search || roleFilter !== 'all' || statusFilter !== 'all'
                ? 'لا توجد نتائج مطابقة'
                : 'لا يوجد مستخدمون بعد'}
            </p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              {search || roleFilter !== 'all' || statusFilter !== 'all'
                ? 'جرب تغيير معايير البحث أو الفلتر'
                : 'أضف مستخدمين جدد للنظام للبدء'}
            </p>
            {!search && roleFilter === 'all' && statusFilter === 'all' && (
              <Button
                className="mt-4 bg-emerald-600 hover:bg-emerald-700"
                onClick={() => setShowAddDialog(true)}
              >
                <Plus className="w-4 h-4 ml-1" />
                إضافة أول مستخدم
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border overflow-hidden shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/40 dark:via-teal-950/40 dark:to-emerald-950/40">
                <TableHead className="font-semibold">المستخدم</TableHead>
                <TableHead className="font-semibold">الدور</TableHead>
                <TableHead className="font-semibold hidden md:table-cell">العيادة</TableHead>
                <TableHead className="font-semibold hidden lg:table-cell">آخر نشاط</TableHead>
                <TableHead className="font-semibold">الحالة</TableHead>
                <TableHead className="font-semibold">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user: any, index: number) => {
                const config = roleConfig[user.role] || roleConfig.EMPLOYEE
                const RoleIcon = config.icon
                const clinicName = getClinicName(user)

                return (
                  <TableRow
                    key={user.id}
                    className={`
                      transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20
                      ${index % 2 === 1 ? 'bg-muted/30' : ''}
                      ${!user.isActive ? 'opacity-60' : ''}
                    `}
                    style={{
                      animation: 'fadeInUp 0.3s ease-out',
                      animationDelay: `calc(${index} * 50ms)`,
                      animationFillMode: 'both',
                    }}
                  >
                    {/* User with avatar */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${config.gradient} flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm`}>
                          {user.name?.charAt(0) || 'م'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{user.name}</p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Mail className="w-3 h-3 shrink-0" />
                            <span dir="ltr" className="truncate">{user.email}</span>
                          </div>
                          {user.phone && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                              <Phone className="w-3 h-3 shrink-0" />
                              <span dir="ltr">{user.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Role badge */}
                    <TableCell>
                      <Badge className={`${config.badgeClass} gap-1 text-xs`}>
                        <RoleIcon className="w-3 h-3" />
                        {config.label}
                      </Badge>
                    </TableCell>

                    {/* Clinic */}
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground max-w-[180px]">
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{clinicName}</span>
                      </div>
                    </TableCell>

                    {/* Last activity */}
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        {getLastLogin(user)}
                      </div>
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={user.isActive
                          ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30'
                          : 'border-red-300 text-red-700 dark:border-red-700 dark:text-red-400 bg-red-50/50 dark:bg-red-950/30'
                        }
                      >
                        <Activity className="w-3 h-3 ml-1" />
                        {user.isActive ? 'نشط' : 'غير نشط'}
                      </Badge>
                    </TableCell>

                    {/* Actions */}
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/30 dark:hover:text-blue-400"
                          onClick={() => handleEdit(user)}
                          title="تعديل"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`h-8 w-8 ${
                            user.isActive
                              ? 'hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/30 dark:hover:text-red-400'
                              : 'hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-900/30 dark:hover:text-green-400'
                          }`}
                          onClick={() => toggleActiveMutation.mutate({ id: user.id, isActive: !user.isActive })}
                          title={user.isActive ? 'تعطيل' : 'تفعيل'}
                        >
                          {user.isActive ? (
                            <ToggleRight className="w-4 h-4 text-red-500" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-green-500" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Add User Dialog */}
      <AddUserDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        clinics={clinics}
        token={token}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['users'] })}
      />

      {/* Edit User Dialog */}
      <EditUserDialog
        open={showEditDialog}
        onOpenChange={(open) => {
          setShowEditDialog(open)
          if (!open) setEditingUser(null)
        }}
        user={editingUser}
        token={token}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['users'] })}
      />
    </div>
  )
}

// ── Add User Dialog ──────────────────────────────────────────────────
function AddUserDialog({
  open,
  onOpenChange,
  clinics,
  token,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  clinics: any[]
  token: string | null
  onSuccess: () => void
}) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'EMPLOYEE',
    clinicId: '',
    specialty: '',
    licenseNo: '',
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء المستخدم')
      }
      return res.json()
    },
    onSuccess: () => {
      onSuccess()
      onOpenChange(false)
      setForm({ name: '', email: '', password: '', phone: '', role: 'EMPLOYEE', clinicId: '', specialty: '', licenseNo: '' })
      toast.success('تم إنشاء المستخدم بنجاح')
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.password) return
    createMutation.mutate()
  }

  // Reset form when dialog closes
  const handleOpenChange = (val: boolean) => {
    if (!val) {
      setForm({ name: '', email: '', password: '', phone: '', role: 'EMPLOYEE', clinicId: '', specialty: '', licenseNo: '' })
    }
    onOpenChange(val)
  }

  const showDoctorFields = form.role === 'DOCTOR'
  const showClinicSelector = form.role === 'EMPLOYEE'

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600" />
            إضافة مستخدم جديد
          </DialogTitle>
          <DialogDescription className="sr-only">
            نموذج إضافة مستخدم جديد للنظام
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <Label>كلمة المرور *</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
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
              <Label>الدور *</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v, clinicId: '' })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMPLOYEE">موظف</SelectItem>
                  <SelectItem value="DOCTOR">طبيب</SelectItem>
                  <SelectItem value="SUPER_ADMIN">مدير النظام</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {showClinicSelector && (
              <div className="space-y-2">
                <Label>العيادة *</Label>
                <Select value={form.clinicId} onValueChange={(v) => setForm({ ...form, clinicId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر العيادة" />
                  </SelectTrigger>
                  <SelectContent>
                    {clinics.map((clinic: any) => (
                      <SelectItem key={clinic.id} value={clinic.id}>
                        {clinic.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {showDoctorFields && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/50">
              <div className="space-y-2">
                <Label>التخصص</Label>
                <Input
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  placeholder="تقويم أسنان"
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
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              إلغاء
            </Button>
            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={createMutation.isPending || !form.name.trim() || !form.email.trim() || !form.password || (showClinicSelector && !form.clinicId)}
            >
              {createMutation.isPending ? 'جاري الإنشاء...' : 'إنشاء المستخدم'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Edit User Dialog ─────────────────────────────────────────────────
function EditUserDialog({
  open,
  onOpenChange,
  user,
  token,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: any
  token: string | null
  onSuccess: () => void
}) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    role: 'EMPLOYEE',
    isActive: true,
  })

  // Update form when user changes
  const [prevUser, setPrevUser] = useState(user)
  const [prevOpen, setPrevOpen] = useState(open)
  if (user !== prevUser || (open && !prevOpen)) {
    setPrevUser(user)
    setPrevOpen(open)
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        role: user.role || 'EMPLOYEE',
        isActive: user.isActive ?? true,
      })
    }
  }
  if (!open && prevOpen) {
    setPrevOpen(false)
  }

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث المستخدم')
      }
      return res.json()
    },
    onSuccess: () => {
      onSuccess()
      onOpenChange(false)
      toast.success('تم تحديث المستخدم بنجاح')
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    updateMutation.mutate()
  }

  const config = roleConfig[form.role] || roleConfig.EMPLOYEE

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="w-5 h-5 text-emerald-600" />
            تعديل المستخدم
          </DialogTitle>
          <DialogDescription className="sr-only">
            نموذج تعديل بيانات المستخدم
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* User info display */}
          {user && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
              <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${config.gradient} flex items-center justify-center text-white font-bold shadow-sm`}>
                {user.name?.charAt(0) || 'م'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{user.email}</p>
                <Badge className={`${config.badgeClass} gap-1 text-xs mt-0.5`}>
                  {config.label}
                </Badge>
              </div>
            </div>
          )}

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
              <Label>الهاتف</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>الدور</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMPLOYEE">موظف</SelectItem>
                  <SelectItem value="DOCTOR">طبيب</SelectItem>
                  <SelectItem value="SUPER_ADMIN">مدير النظام</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 flex items-center gap-3 pt-6">
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm({ ...form, isActive: v })}
              />
              <Label className="cursor-pointer">
                {form.isActive ? (
                  <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <UserCheck className="w-4 h-4" />
                    نشط
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
                    <UserX className="w-4 h-4" />
                    غير نشط
                  </span>
                )}
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={updateMutation.isPending || !form.name.trim()}
            >
              {updateMutation.isPending ? 'جاري التحديث...' : 'تحديث'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
