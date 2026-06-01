'use client'

import { useState, useMemo, useEffect, Fragment } from 'react'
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
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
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
  Edit,
  Users,
  Search,
  ShieldCheck,
  CheckCircle2,
  Lock,
  UserCog,
  Stethoscope,
  Crown,
  Eye,
  Pencil,
  Trash2,
  Archive,
  XCircle,
  Download,
  Settings,
  CreditCard,
  Package,
  CalendarDays,
  BarChart3,
  Database,
  ChevronDown,
  ChevronUp,
  GitCompare,
  Check,
  X,
  Monitor,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

// ── Permission groups with icons ─────────────────────────────────────
const permissionGroups = [
  { name: 'patients', label: 'المرضى', icon: Users, permissions: ['patients.create', 'patients.read', 'patients.update', 'patients.delete', 'patients.archive'] },
  { name: 'appointments', label: 'المواعيد', icon: CalendarDays, permissions: ['appointments.create', 'appointments.read', 'appointments.update', 'appointments.delete', 'appointments.cancel'] },
  { name: 'finance', label: 'المالية', icon: CreditCard, permissions: ['finance.create', 'finance.read', 'finance.update', 'finance.delete'] },
  { name: 'inventory', label: 'المخزون', icon: Package, permissions: ['inventory.create', 'inventory.read', 'inventory.update', 'inventory.delete'] },
  { name: 'employees', label: 'الموظفين', icon: UserCog, permissions: ['employees.create', 'employees.read', 'employees.update', 'employees.delete'] },
  { name: 'clinics', label: 'العيادات', icon: Settings, permissions: ['clinics.create', 'clinics.read', 'clinics.update', 'clinics.delete'] },
  { name: 'reports', label: 'التقارير', icon: BarChart3, permissions: ['reports.read', 'reports.export'] },
  { name: 'settings', label: 'الإعدادات', icon: Settings, permissions: ['settings.read', 'settings.update'] },
  { name: 'system', label: 'النظام', icon: Monitor, permissions: ['services.create', 'services.read', 'services.update', 'services.delete'] },
]

const permissionLabels: Record<string, string> = {
  'patients.create': 'إنشاء',
  'patients.read': 'قراءة',
  'patients.update': 'تحديث',
  'patients.delete': 'حذف',
  'patients.archive': 'أرشفة',
  'appointments.create': 'إنشاء',
  'appointments.read': 'قراءة',
  'appointments.update': 'تحديث',
  'appointments.delete': 'حذف',
  'appointments.cancel': 'إلغاء',
  'finance.create': 'إنشاء',
  'finance.read': 'قراءة',
  'finance.update': 'تحديث',
  'finance.delete': 'حذف',
  'inventory.create': 'إنشاء',
  'inventory.read': 'قراءة',
  'inventory.update': 'تحديث',
  'inventory.delete': 'حذف',
  'employees.create': 'إنشاء',
  'employees.read': 'قراءة',
  'employees.update': 'تحديث',
  'employees.delete': 'حذف',
  'clinics.create': 'إنشاء',
  'clinics.read': 'قراءة',
  'clinics.update': 'تحديث',
  'clinics.delete': 'حذف',
  'services.create': 'إنشاء',
  'services.read': 'قراءة',
  'services.update': 'تحديث',
  'services.delete': 'حذف',
  'reports.read': 'قراءة',
  'reports.export': 'تصدير',
  'settings.read': 'قراءة',
  'settings.update': 'تحديث',
}

// ── Module icons (for backward compat) ────────────────────────────────
const moduleIconMap: Record<string, React.ElementType> = {
  patients: Users,
  appointments: CalendarDays,
  finance: CreditCard,
  inventory: Package,
  employees: UserCog,
  clinics: Settings,
  services: Stethoscope,
  reports: Download,
  settings: Settings,
  system: Monitor,
}

// ── System roles ─────────────────────────────────────────────────────
const SYSTEM_ROLES = ['SUPER_ADMIN', 'DOCTOR', 'EMPLOYEE']

// Count total permissions across all groups
const TOTAL_PERMISSIONS = permissionGroups.reduce((sum, g) => sum + g.permissions.length, 0)

// ── Stat Card ────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, gradient }: {
  icon: React.ElementType; label: string; value: string | number; gradient: string
}) {
  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center bg-gradient-to-br ${gradient} text-white`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold leading-none">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main Component ───────────────────────────────────────────────────
export function RolesPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingRole, setEditingRole] = useState<any>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showCompare, setShowCompare] = useState(false)

  const { data: roles, isLoading } = useQuery({
    queryKey: ['roles', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/roles?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load roles')
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (roleData: any) => {
      const res = await fetch('/api/roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...roleData, clinicId: currentClinicId }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء الدور')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] })
      setShowForm(false)
      setEditingRole(null)
      toast({ 
        title: 'تم إنشاء الدور بنجاح ✅',
        description: 'تم حفظ الدور والصلاحيات المحددة'
      })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data: roleData }: { id: string; data: any }) => {
      const res = await fetch(`/api/roles/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(roleData),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الدور')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] })
      setShowForm(false)
      setEditingRole(null)
      toast({ 
        title: 'تم تحديث الدور بنجاح ✅',
        description: 'تم حفظ التعديلات على الدور والصلاحيات'
      })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  // ── Computed stats ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    const all = roles || []
    const totalRoles = all.length
    const systemRoles = all.filter((r: any) => SYSTEM_ROLES.includes(r.name)).length
    const customRoles = totalRoles - systemRoles
    const totalPermissions = all.reduce((sum: number, r: any) => sum + (r.permissions?.length || 0), 0)
    return { totalRoles, systemRoles, customRoles, totalPermissions }
  }, [roles])

  // ── Filtered roles ─────────────────────────────────────────────────
  const filteredRoles = useMemo(() => {
    const all = roles || []
    if (!searchQuery) return all
    const q = searchQuery.toLowerCase()
    return all.filter((r: any) =>
      r.name?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
    )
  }, [roles, searchQuery])

  // ── Get permissions for a role ────────────────────────────────────
  const getRolePermissionNames = (role: any): string[] => {
    if (!role.permissions) return []
    return role.permissions.map((p: any) => p.permission?.name || p.permissionId)
  }

  // ── Is system role ─────────────────────────────────────────────────
  const isSystemRole = (role: any) => SYSTEM_ROLES.includes(role.name)

  // ── Role icon based on name ────────────────────────────────────────
  const getRoleIcon = (role: any): React.ElementType => {
    if (role.name === 'SUPER_ADMIN') return Crown
    if (role.name === 'DOCTOR') return Stethoscope
    if (role.name === 'EMPLOYEE') return UserCog
    return Shield
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          الأدوار والصلاحيات
        </h2>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-1.5"
            onClick={() => setShowCompare(true)}
          >
            <GitCompare className="w-4 h-4" />
            مقارنة الأدوار
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => {
              setEditingRole(null)
              setShowForm(true)
            }}
          >
            <Plus className="w-4 h-4 ml-1" />
            إضافة دور
          </Button>
        </div>
      </div>

      {/* ── Summary Statistics ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          icon={Shield}
          label="إجمالي الأدوار"
          value={stats.totalRoles}
          gradient="from-emerald-500 to-emerald-700"
        />
        <StatCard
          icon={Lock}
          label="أدوار النظام"
          value={stats.systemRoles}
          gradient="from-teal-500 to-teal-700"
        />
        <StatCard
          icon={UserCog}
          label="أدوار مخصصة"
          value={stats.customRoles}
          gradient="from-green-500 to-green-700"
        />
        <StatCard
          icon={CheckCircle2}
          label="إجمالي الصلاحيات"
          value={stats.totalPermissions}
          gradient="from-amber-500 to-amber-700"
        />
      </div>

      {/* ── Search ─────────────────────────────────────────────────── */}
      <div className="relative max-w-xs">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="بحث بالاسم أو الوصف..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pr-9"
        />
      </div>

      {/* ── Content ────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : !filteredRoles || filteredRoles.length === 0 ? (
        /* ── Better Empty State ─────────────────────────────────────── */
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/20 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-10 h-10 text-emerald-500 dark:text-emerald-400" />
            </div>
            <p className="text-lg font-medium text-muted-foreground">
              {searchQuery ? 'لا توجد أدوار تطابق البحث' : 'لا توجد أدوار'}
            </p>
            <p className="text-sm text-muted-foreground/70 mt-1 max-w-sm mx-auto">
              {searchQuery
                ? 'جرب تغيير كلمات البحث للعثور على الدور المطلوب'
                : 'أضف أدوارًا مخصصة لتحكم أفضل في صلاحيات الموظفين والوصول إلى الوحدات'}
            </p>
            {!searchQuery && (
              <Button
                className="mt-4 bg-emerald-600 hover:bg-emerald-700"
                onClick={() => {
                  setEditingRole(null)
                  setShowForm(true)
                }}
              >
                <Plus className="w-4 h-4 ml-1" />
                إضافة دور جديد
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRoles.map((role: any, index: number) => {
            const isSys = isSystemRole(role)
            const RoleIcon = getRoleIcon(role)
            const permNames = getRolePermissionNames(role)
            const permCount = permNames.length
            const permPercent = TOTAL_PERMISSIONS > 0 ? Math.round((permCount / TOTAL_PERMISSIONS) * 100) : 0

            return (
              <Card
                key={role.id}
                className={`
                  overflow-hidden hover:shadow-lg transition-all duration-300
                  ${isSys ? 'border-teal-200 dark:border-teal-800' : 'border-emerald-200 dark:border-emerald-800'}
                `}
                style={{ animationDelay: `${index * 60}ms` }}
              >
                {/* ── Gradient Header ─────────────────────────────────── */}
                <div className={`
                  h-2
                  ${isSys
                    ? 'bg-gradient-to-l from-teal-500 via-teal-400 to-teal-600'
                    : 'bg-gradient-to-l from-emerald-500 via-emerald-400 to-emerald-600'
                  }
                `} />

                <CardContent className="p-4">
                  {/* ── Role Header ────────────────────────────────────── */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-11 h-11 rounded-xl flex items-center justify-center
                        ${isSys
                          ? 'bg-gradient-to-br from-teal-500 to-teal-700 text-white'
                          : 'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white'
                        }
                      `}>
                        <RoleIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{role.name}</h3>
                          {isSys && (
                            <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300 text-[10px] px-1.5 py-0">
                              دور نظام
                            </Badge>
                          )}
                          {role.isDefault && !isSys && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              افتراضي
                            </Badge>
                          )}
                        </div>
                        {role.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{role.description}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ── Permission Count Badge + Progress ────────────── */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs text-muted-foreground">الصلاحيات</span>
                      <Badge variant="outline" className="text-[10px] h-5 px-1.5 gap-1">
                        {permCount}/{TOTAL_PERMISSIONS}
                      </Badge>
                    </div>
                    <Progress
                      value={permPercent}
                      className={`h-1.5 ${isSys ? '[&>[data-slot=progress-indicator]]:bg-teal-500' : '[&>[data-slot=progress-indicator]]:bg-emerald-500'}`}
                    />
                    <p className="text-[10px] text-muted-foreground mt-1">{permPercent}% تغطية</p>
                  </div>

                  {/* ── Permission Group Pills ────────────────────────── */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {permissionGroups.map((group) => {
                      const groupPermCount = group.permissions.filter(p => permNames.includes(p)).length
                      const hasActive = groupPermCount > 0
                      const GroupIcon = group.icon
                      return (
                        <div
                          key={group.name}
                          className={`
                            flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px]
                            ${hasActive
                              ? isSys
                                ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-muted/50 text-muted-foreground'
                            }
                          `}
                        >
                          <GroupIcon className="w-3 h-3" />
                          <span>{group.label}</span>
                          {hasActive && (
                            <span className="opacity-70">({groupPermCount}/{group.permissions.length})</span>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {/* ── Footer ─────────────────────────────────────────── */}
                  <div className="flex items-center justify-between pt-3 border-t">
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Users className="w-3.5 h-3.5" />
                      {role.employees?.length || 0} موظف
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs gap-1 hover:text-emerald-600"
                      onClick={() => {
                        setEditingRole(role)
                        setShowForm(true)
                      }}
                    >
                      <Edit className="w-3.5 h-3.5" />
                      تعديل
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <RoleFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open)
          if (!open) setEditingRole(null)
        }}
        role={editingRole}
        onSubmit={(roleData) => {
          if (editingRole) {
            updateMutation.mutate({ id: editingRole.id, data: roleData })
          } else {
            createMutation.mutate(roleData)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />

      {/* ── Role Comparison Dialog ──────────────────────────────────── */}
      <RoleCompareDialog
        open={showCompare}
        onOpenChange={setShowCompare}
        roles={roles || []}
      />
    </div>
  )
}

// ── Role Comparison Dialog ────────────────────────────────────────────
function RoleCompareDialog({
  open,
  onOpenChange,
  roles,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  roles: any[]
}) {
  const getRolePermissionNames = (role: any): string[] => {
    if (!role.permissions) return []
    return role.permissions.map((p: any) => p.permission?.name || p.permissionId)
  }

  // All unique permissions across all groups
  const allPermissions = useMemo(() => {
    return permissionGroups.flatMap(g => g.permissions)
  }, [])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[85vh]" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-emerald-600" />
            مقارنة الأدوار
          </DialogTitle>
          <DialogDescription className="sr-only">
            جدول مقارنة صلاحيات الأدوار
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[65vh]">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/30 dark:via-teal-950/30 dark:to-emerald-950/30">
                  <TableHead className="sticky right-0 bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/30 dark:via-teal-950/30 dark:to-emerald-950/30 min-w-[180px]">الصلاحية</TableHead>
                  {roles.map((role: any) => (
                    <TableHead key={role.id} className="text-center min-w-[100px]">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="font-semibold text-xs">{role.name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {getRolePermissionNames(role).length}/{TOTAL_PERMISSIONS}
                        </span>
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {permissionGroups.map((group) => {
                  const GroupIcon = group.icon
                  return (
                    <Fragment key={group.name}>
                      {/* Group header row */}
                      <TableRow key={`group-${group.name}`} className="bg-muted/30">
                        <TableCell className="sticky right-0 bg-muted/30 font-semibold" colSpan={1}>
                          <div className="flex items-center gap-2">
                            <GroupIcon className="w-4 h-4 text-emerald-600" />
                            <span>{group.label}</span>
                          </div>
                        </TableCell>
                        {roles.map((role: any) => (
                          <TableCell key={`group-${group.name}-${role.id}`} className="text-center">
                            <span className="text-[10px] text-muted-foreground">
                              {group.permissions.filter(p => getRolePermissionNames(role).includes(p)).length}/{group.permissions.length}
                            </span>
                          </TableCell>
                        ))}
                      </TableRow>
                      {/* Permission rows */}
                      {group.permissions.map((perm) => (
                        <TableRow key={perm}>
                          <TableCell className="sticky right-0 bg-background text-xs pr-8">
                            {permissionLabels[perm] || perm}
                          </TableCell>
                          {roles.map((role: any) => {
                            const hasPermission = getRolePermissionNames(role).includes(perm)
                            return (
                              <TableCell key={`${perm}-${role.id}`} className="text-center">
                                {hasPermission ? (
                                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                                    <Check className="w-3.5 h-3.5" />
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-50 dark:bg-red-900/20 text-red-400 dark:text-red-500">
                                    <X className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </TableCell>
                            )
                          })}
                        </TableRow>
                      ))}
                    </Fragment>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Role Form Dialog with Permission Group Cards ─────────────────────
function RoleFormDialog({
  open,
  onOpenChange,
  role,
  onSubmit,
  isPending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  role: any
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (role) {
      setName(role.name || '')
      setDescription(role.description || '')
      setSelectedPermissions(
        role.permissions?.map((p: any) => p.permission?.name || p.permissionId) || []
      )
    } else {
      setName('')
      setDescription('')
      setSelectedPermissions([])
    }
    setExpandedGroups({})
  }, [role, open])

  const togglePermission = (perm: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    )
  }

  const toggleModule = (module: typeof permissionGroups[0]) => {
    const allSelected = module.permissions.every((p) => selectedPermissions.includes(p))
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((p) => !module.permissions.includes(p)))
    } else {
      setSelectedPermissions((prev) => [...new Set([...prev, ...module.permissions])])
    }
  }

  const toggleGroupExpand = (groupName: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSubmit({ name, description, permissions: selectedPermissions })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh]" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600" />
            {role ? 'تعديل الدور' : 'إضافة دور جديد'}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {role ? 'نموذج تعديل بيانات الدور والصلاحيات' : 'نموذج إضافة دور جديد مع الصلاحيات'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>اسم الدور *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>الوصف</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>الصلاحيات</Label>
              <Badge variant="outline" className="text-xs">
                {selectedPermissions.length}/{TOTAL_PERMISSIONS} صلاحية محددة
              </Badge>
            </div>
            <ScrollArea className="h-96 border rounded-lg p-3">
              <div className="space-y-2">
                {permissionGroups.map((group) => {
                  const allSelected = group.permissions.every((p) => selectedPermissions.includes(p))
                  const someSelected = group.permissions.some((p) => selectedPermissions.includes(p))
                  const activeCount = group.permissions.filter(p => selectedPermissions.includes(p)).length
                  const isExpanded = expandedGroups[group.name] ?? someSelected
                  const GroupIcon = group.icon

                  return (
                    <Collapsible
                      key={group.name}
                      open={isExpanded}
                      onOpenChange={() => toggleGroupExpand(group.name)}
                      className={`
                        border rounded-lg transition-colors
                        ${someSelected
                          ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/10'
                          : 'border-border'
                        }
                      `}
                    >
                      {/* Group Header */}
                      <CollapsibleTrigger asChild>
                        <div className="flex items-center gap-2 p-3 cursor-pointer hover:bg-muted/50 rounded-t-lg">
                          <Checkbox
                            checked={allSelected}
                            onCheckedChange={(e) => {
                              e?.stopPropagation?.()
                              toggleModule(group)
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <div className={`
                            w-7 h-7 rounded-md flex items-center justify-center
                            ${someSelected
                              ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                              : 'bg-muted text-muted-foreground'
                            }
                          `}>
                            <GroupIcon className="w-4 h-4" />
                          </div>
                          <span className="font-medium text-sm flex-1">{group.label}</span>
                          {someSelected && (
                            <Badge variant="outline" className="text-[10px] h-5 px-1.5 gap-0.5">
                              {activeCount}/{group.permissions.length}
                            </Badge>
                          )}
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                      </CollapsibleTrigger>

                      {/* Group Content - Permission Toggles */}
                      <CollapsibleContent>
                        <div className="px-3 pb-3 flex flex-wrap gap-2">
                          {group.permissions.map((perm) => {
                            const isSelected = selectedPermissions.includes(perm)
                            return (
                              <label
                                key={perm}
                                className={`
                                  flex items-center gap-1.5 text-sm cursor-pointer px-2 py-1 rounded-md transition-colors
                                  ${isSelected
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                    : 'text-muted-foreground hover:bg-muted'
                                  }
                                `}
                              >
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => togglePermission(perm)}
                                />
                                <span>{permissionLabels[perm] || perm}</span>
                              </label>
                            )
                          })}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  )
                })}
              </div>
            </ScrollArea>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : role ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
