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
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Shield, Plus, Edit, Users } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

const permissionModules = [
  { name: 'patients', label: 'المرضى', permissions: ['patients.create', 'patients.read', 'patients.update', 'patients.delete', 'patients.archive'] },
  { name: 'appointments', label: 'المواعيد', permissions: ['appointments.create', 'appointments.read', 'appointments.update', 'appointments.delete', 'appointments.cancel'] },
  { name: 'finance', label: 'المالية', permissions: ['finance.create', 'finance.read', 'finance.update', 'finance.delete'] },
  { name: 'inventory', label: 'المخزون', permissions: ['inventory.create', 'inventory.read', 'inventory.update', 'inventory.delete'] },
  { name: 'employees', label: 'الموظفين', permissions: ['employees.create', 'employees.read', 'employees.update', 'employees.delete'] },
  { name: 'clinics', label: 'العيادات', permissions: ['clinics.create', 'clinics.read', 'clinics.update', 'clinics.delete'] },
  { name: 'services', label: 'الخدمات', permissions: ['services.create', 'services.read', 'services.update', 'services.delete'] },
  { name: 'reports', label: 'التقارير', permissions: ['reports.read', 'reports.export'] },
  { name: 'settings', label: 'الإعدادات', permissions: ['settings.read', 'settings.update'] },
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

export function RolesPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingRole, setEditingRole] = useState<any>(null)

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
      toast({ title: 'تم إنشاء الدور بنجاح' })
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
      toast({ title: 'تم تحديث الدور بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">الأدوار والصلاحيات</h2>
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

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : !roles || roles.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد أدوار</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role: any) => (
            <Card key={role.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{role.name}</h3>
                      {role.description && (
                        <p className="text-xs text-muted-foreground">{role.description}</p>
                      )}
                    </div>
                  </div>
                  {role.isDefault && (
                    <Badge variant="secondary">افتراضي</Badge>
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>الصلاحيات: {role.permissions?.length || 0}</span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {role.employees?.length || 0} موظف
                  </span>
                </div>

                <div className="mt-3 pt-3 border-t">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={() => {
                      setEditingRole(role)
                      setShowForm(true)
                    }}
                  >
                    <Edit className="w-3.5 h-3.5 ml-1" />
                    تعديل
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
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
    </div>
  )
}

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

  const prevRole = useState(role)[0]
  if (role !== prevRole) {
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
  }

  const togglePermission = (perm: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    )
  }

  const toggleModule = (module: typeof permissionModules[0]) => {
    const allSelected = module.permissions.every((p) => selectedPermissions.includes(p))
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((p) => !module.permissions.includes(p)))
    } else {
      setSelectedPermissions((prev) => [...new Set([...prev, ...module.permissions])])
    }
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
          <DialogTitle>{role ? 'تعديل الدور' : 'إضافة دور جديد'}</DialogTitle>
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
            <Label>الصلاحيات</Label>
            <ScrollArea className="h-80 border rounded-lg p-4">
              {permissionModules.map((module) => {
                const allSelected = module.permissions.every((p) => selectedPermissions.includes(p))
                return (
                  <div key={module.name} className="mb-4 last:mb-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={() => toggleModule(module)}
                      />
                      <span className="font-medium text-sm">{module.label}</span>
                    </div>
                    <div className="flex flex-wrap gap-2 mr-6">
                      {module.permissions.map((perm) => (
                        <label
                          key={perm}
                          className="flex items-center gap-1.5 text-sm cursor-pointer"
                        >
                          <Checkbox
                            checked={selectedPermissions.includes(perm)}
                            onCheckedChange={() => togglePermission(perm)}
                          />
                          <span>{permissionLabels[perm] || perm}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )
              })}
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
