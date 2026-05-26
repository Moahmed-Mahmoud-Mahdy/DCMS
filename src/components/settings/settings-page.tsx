'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { User, Lock, Building2, Mail, Phone, Shield, Clock, Globe, Palette, Bell, Database, Pencil, Activity, CalendarDays, ArrowLeft } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

function ClinicNameInput({ clinicId }: { clinicId: string }) {
  const token = useAuthStore((s) => s.token)
  const { data: clinics } = useQuery({
    queryKey: ['settings-clinics'],
    queryFn: async () => {
      const res = await fetch('/api/clinics?all=true', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data) ? data : (data.clinics || [])
    },
  })
  const clinic = clinics?.find((c: any) => c.id === clinicId)
  return <Input value={clinic?.name || clinicId} disabled />
}

export function SettingsPage() {
  const { user, token, currentClinicId, setUser } = useAuthStore()
  const navigate = useNavigationStore((s) => s.navigate)
  const queryClient = useQueryClient()

  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editName, setEditName] = useState(user?.name || '')
  const [editPhone, setEditPhone] = useState(user?.phone || '')

  // Fetch audit logs for activity stats
  const { data: auditLogs, isLoading: isAuditLoading } = useQuery({
    queryKey: ['settings-audit-logs', user?.id],
    queryFn: async () => {
      try {
        const res = await fetch('/api/audit-logs', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return []
        return res.json() as Promise<any[]>
      } catch {
        return []
      }
    },
    enabled: !!token && user?.role === 'SUPER_ADMIN',
  })

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: async (data: { name: string; phone: string }) => {
      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث البيانات')
      }
      return res.json()
    },
    onSuccess: (data) => {
      if (data.user && setUser) {
        setUser({ ...user, ...data.user } as any)
      }
      queryClient.invalidateQueries({ queryKey: ['settings-audit-logs'] })
      toast.success('تم تحديث البيانات بنجاح')
      setEditDialogOpen(false)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleEditOpen = () => {
    setEditName(user?.name || '')
    setEditPhone(user?.phone || '')
    setEditDialogOpen(true)
  }

  const handleSave = () => {
    if (!editName.trim()) {
      toast.error('الاسم مطلوب')
      return
    }
    updateMutation.mutate({ name: editName, phone: editPhone })
  }

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'مدير النظام'
      : user?.role === 'DOCTOR'
        ? 'طبيب'
        : 'موظف'

  // Calculate activity stats
  const userLogs = (auditLogs || []).filter((l: any) => l.userId === user?.id)
  const lastLogin = userLogs.find((l: any) => l.action === 'LOGIN')
  const now = new Date()
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const actionsThisMonth = userLogs.filter((l: any) => new Date(l.createdAt) >= thisMonthStart).length
  const userCreatedAt = user?.createdAt ? new Date(user.createdAt as string) : null
  const daysSinceCreation = userCreatedAt
    ? Math.floor((now.getTime() - userCreatedAt.getTime()) / (1000 * 60 * 60 * 24))
    : 0

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold">الإعدادات</h2>
        <p className="text-sm text-muted-foreground mt-1">إدارة حسابك وتفضيلات النظام</p>
      </div>

      {/* Profile Info Card */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-l from-emerald-500 to-teal-600 p-6 text-white">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20 border-4 border-white/30 shadow-lg">
              <AvatarFallback className="bg-white/20 text-white text-3xl font-bold backdrop-blur-sm">
                {user?.name?.charAt(0) || 'م'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="text-xl font-bold">{user?.name}</h3>
              <p className="text-emerald-100">{roleLabel}</p>
              <p className="text-emerald-200 text-sm mt-1" dir="ltr">{user?.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm hover:bg-white/30">
                {user?.role === 'SUPER_ADMIN' ? 'وصول كامل' : user?.role === 'DOCTOR' ? 'وصول طبيب' : 'وصول محدود'}
              </Badge>
              <Button
                size="sm"
                variant="secondary"
                className="bg-white/20 text-white border-0 backdrop-blur-sm hover:bg-white/30 gap-1"
                onClick={handleEditOpen}
              >
                <Pencil className="w-3.5 h-3.5" />
                تعديل الملف الشخصي
              </Button>
            </div>
          </div>
        </div>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-muted-foreground">
                <Mail className="w-3.5 h-3.5" />
                البريد الإلكتروني
              </Label>
              <Input value={user?.email || ''} disabled dir="ltr" className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="w-3.5 h-3.5" />
                الهاتف
              </Label>
              <Input value={user?.phone || 'غير محدد'} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-muted-foreground">
                <Shield className="w-3.5 h-3.5" />
                الدور
              </Label>
              <Input value={roleLabel} disabled className="bg-muted/50" />
            </div>
            {currentClinicId && (
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5 text-muted-foreground">
                  <Building2 className="w-3.5 h-3.5" />
                  العيادة الحالية
                </Label>
                <ClinicNameInput clinicId={currentClinicId} />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Activity Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {isAuditLoading ? (
          <>
            <Card className="shadow-sm"><CardContent className="p-4 flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-xl" /><div className="flex-1"><Skeleton className="h-3 w-20 mb-2" /><Skeleton className="h-4 w-28" /></div></CardContent></Card>
            <Card className="shadow-sm"><CardContent className="p-4 flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-xl" /><div className="flex-1"><Skeleton className="h-3 w-24 mb-2" /><Skeleton className="h-4 w-16" /></div></CardContent></Card>
            <Card className="shadow-sm"><CardContent className="p-4 flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-xl" /><div className="flex-1"><Skeleton className="h-3 w-20 mb-2" /><Skeleton className="h-4 w-24" /></div></CardContent></Card>
          </>
        ) : (
          <>
            <Card className="shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">آخر تسجيل دخول</p>
                  <p className="text-sm font-semibold truncate">
                    {lastLogin
                      ? new Date(lastLogin.createdAt).toLocaleDateString('ar', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'غير متوفر'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">الإجراءات هذا الشهر</p>
                  <p className="text-sm font-semibold">
                    {actionsThisMonth} إجراء
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">مدة الاستخدام</p>
                  <p className="text-sm font-semibold">
                    منذ {daysSinceCreation} {daysSinceCreation === 1 ? 'يوم' : daysSinceCreation === 2 ? 'يومين' : daysSinceCreation <= 10 ? 'أيام' : 'يوم'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Quick Settings Grid - Enhanced */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Security */}
        <Card
          className="card-hover-lift cursor-pointer group border-l-4 border-l-red-500 dark:border-l-red-400"
          onClick={() => navigate('change-password')}
        >
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Lock className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">الأمان</h3>
              <p className="text-sm text-muted-foreground mt-1">تغيير كلمة المرور الخاصة بك للحفاظ على أمان حسابك</p>
            </div>
            <ArrowLeft className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0 mt-1" />
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card
          className="card-hover-lift cursor-pointer group border-l-4 border-l-amber-500 dark:border-l-amber-400"
          onClick={() => navigate('notifications')}
        >
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Bell className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">الإشعارات</h3>
              <p className="text-sm text-muted-foreground mt-1">عرض وإدارة إشعارات النظام</p>
            </div>
            <ArrowLeft className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0 mt-1" />
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="card-hover-lift group border-l-4 border-l-purple-500 dark:border-l-purple-400">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Palette className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">المظهر</h3>
              <p className="text-sm text-muted-foreground mt-1">الوضع الداكن / الفاتح — استخدم زر التبديل في الشريط العلوي</p>
            </div>
            <ArrowLeft className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0 mt-1" />
          </CardContent>
        </Card>

        {/* System Info */}
        <Card className="card-hover-lift group border-l-4 border-l-sky-500 dark:border-l-sky-400">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Database className="w-6 h-6 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">معلومات النظام</h3>
              <p className="text-sm text-muted-foreground mt-1">الإصدار 1.0.0 — نظام إدارة عيادات الأسنان</p>
            </div>
            <ArrowLeft className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0 mt-1" />
          </CardContent>
        </Card>
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-5 h-5 text-emerald-600" />
              تعديل الملف الشخصي
            </DialogTitle>
            <DialogDescription>
              قم بتحديث معلوماتك الشخصية
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-muted-foreground" />
                الاسم
              </Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="أدخل الاسم"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-phone" className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                الهاتف
              </Label>
              <Input
                id="edit-phone"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="أدخل رقم الهاتف"
                dir="ltr"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={updateMutation.isPending}
            >
              إلغاء
            </Button>
            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending || !editName.trim()}
              className="gap-1"
            >
              {updateMutation.isPending ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                'حفظ التغييرات'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
