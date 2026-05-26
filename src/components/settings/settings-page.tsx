'use client'

import { useState, useRef, useCallback } from 'react'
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
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  User,
  Lock,
  Building2,
  Mail,
  Phone,
  Shield,
  Clock,
  Globe,
  Palette,
  Bell,
  Database,
  Pencil,
  Activity,
  CalendarDays,
  ArrowLeft,
  Download,
  Upload,
  HardDrive,
  Users,
  CalendarCheck,
  Stethoscope,
  UserCog,
  CreditCard,
  AlertTriangle,
  Loader2,
} from 'lucide-react'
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

  // Backup/restore state
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false)
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  // Fetch settings stats (database counts)
  const { data: dbStats, isLoading: isDbStatsLoading } = useQuery({
    queryKey: ['settings-stats'],
    queryFn: async () => {
      try {
        const res = await fetch('/api/settings/stats', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return null
        return res.json()
      } catch {
        return null
      }
    },
    enabled: !!token,
  })

  // Fetch clinics count for profile
  const { data: clinicsData } = useQuery({
    queryKey: ['settings-clinics-list'],
    queryFn: async () => {
      try {
        const res = await fetch('/api/clinics?all=true', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return []
        const data = await res.json()
        return Array.isArray(data) ? data : (data.clinics || [])
      } catch {
        return []
      }
    },
    enabled: !!token,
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

  // Profile: "عضو منذ" formatted date
  const memberSince = userCreatedAt
    ? userCreatedAt.toLocaleDateString('ar', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'غير متوفر'

  // Clinics count for profile
  const clinicsCount = clinicsData?.length || 0

  // Last backup date from localStorage
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null)
  useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('dcms-last-backup-date')
      if (saved) setLastBackupDate(saved)
    }
  })

  // Last password change (from audit logs)
  const lastPasswordChange = userLogs.find((l: any) => l.action === 'UPDATE' && l.module === 'auth')
  const lastPasswordChangeDate = lastPasswordChange
    ? new Date(lastPasswordChange.createdAt).toLocaleDateString('ar', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'غير متوفر'

  // Backup handler
  const handleBackup = useCallback(async () => {
    if (!token) return
    setIsBackingUp(true)
    try {
      const res = await fetch('/api/backup', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل التصدير')
      }
      const data = await res.json()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dcms-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      const backupDate = new Date().toISOString()
      localStorage.setItem('dcms-last-backup-date', backupDate)
      setLastBackupDate(backupDate)

      toast.success('تم تصدير النسخة الاحتياطية بنجاح')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'فشل التصدير')
    } finally {
      setIsBackingUp(false)
    }
  }, [token])

  // Restore file selection handler
  const handleRestoreFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.endsWith('.json')) {
      toast.error('يرجى اختيار ملف JSON')
      return
    }
    setPendingRestoreFile(file)
    setRestoreConfirmOpen(true)
    // Reset input so same file can be selected again
    e.target.value = ''
  }, [])

  // Restore confirmation handler
  const handleRestoreConfirm = useCallback(async () => {
    if (!pendingRestoreFile || !token) return
    setIsRestoring(true)
    setRestoreConfirmOpen(false)

    try {
      const fileContent = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(new Error('فشل قراءة الملف'))
        reader.readAsText(pendingRestoreFile)
      })

      const parsed = JSON.parse(fileContent)
      if (!parsed.version || !parsed.data) {
        throw new Error('هيكل الملف غير صالح')
      }

      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: fileContent,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل الاستعادة')
      }

      const result = await res.json()
      toast.success(result.message || 'تم استعادة البيانات بنجاح')

      // Invalidate all queries to refresh data
      queryClient.invalidateQueries()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'فشل الاستعادة')
    } finally {
      setIsRestoring(false)
      setPendingRestoreFile(null)
    }
  }, [pendingRestoreFile, token, queryClient])

  // Database stat items for the Database card
  const dbStatItems = dbStats
    ? [
        { label: 'المستخدمين', count: dbStats.users },
        { label: 'العيادات', count: dbStats.clinics },
        { label: 'المرضى', count: dbStats.patients },
        { label: 'المواعيد', count: dbStats.appointments },
        { label: 'الخدمات', count: dbStats.services },
        { label: 'الموظفين', count: dbStats.employees },
        { label: 'المدفوعات', count: dbStats.payments },
        { label: 'المصروفات', count: dbStats.expenses },
        { label: 'المخزون', count: dbStats.inventoryItems },
        { label: 'الإشعارات', count: dbStats.notifications },
        { label: 'سجل المراجعة', count: dbStats.auditLogs },
        { label: 'الحضور', count: dbStats.attendance },
        { label: 'الرواتب', count: dbStats.payrolls },
        { label: 'العلاجات', count: dbStats.treatments },
        { label: 'الأطباء', count: dbStats.doctors },
        { label: 'الأدوار', count: dbStats.roles },
      ]
    : []

  // Data statistics for SUPER_ADMIN
  const dataStatsItems = [
    { label: 'المرضى', count: dbStats?.patients || 0, icon: Users, color: 'emerald' },
    { label: 'المواعيد', count: dbStats?.appointments || 0, icon: CalendarCheck, color: 'teal' },
    { label: 'الخدمات', count: dbStats?.services || 0, icon: Stethoscope, color: 'cyan' },
    { label: 'الموظفين', count: dbStats?.employees || 0, icon: UserCog, color: 'amber' },
    { label: 'المدفوعات', count: dbStats?.payments || 0, icon: CreditCard, color: 'green' },
  ] as const

  const colorMap: Record<string, { bg: string; text: string; darkBg: string; darkText: string; gradient: string }> = {
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', darkBg: 'dark:bg-emerald-900/20', darkText: 'dark:text-emerald-400', gradient: 'from-emerald-500 to-emerald-600' },
    teal: { bg: 'bg-teal-50', text: 'text-teal-600', darkBg: 'dark:bg-teal-900/20', darkText: 'dark:text-teal-400', gradient: 'from-teal-500 to-teal-600' },
    cyan: { bg: 'bg-cyan-50', text: 'text-cyan-600', darkBg: 'dark:bg-cyan-900/20', darkText: 'dark:text-cyan-400', gradient: 'from-cyan-500 to-cyan-600' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', darkBg: 'dark:bg-amber-900/20', darkText: 'dark:text-amber-400', gradient: 'from-amber-500 to-amber-600' },
    green: { bg: 'bg-green-50', text: 'text-green-600', darkBg: 'dark:bg-green-900/20', darkText: 'dark:text-green-400', gradient: 'from-green-500 to-green-600' },
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold">الإعدادات</h2>
        <p className="text-sm text-muted-foreground mt-1">إدارة حسابك وتفضيلات النظام</p>
      </div>

      {/* Profile Info Card - Enhanced */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-l from-emerald-500 to-teal-600 p-6 text-white">
          <div className="flex items-center gap-4">
            {/* Profile image placeholder with gradient circle showing first letter */}
            <Avatar className="h-20 w-20 border-4 border-white/30 shadow-lg">
              <AvatarFallback className="bg-gradient-to-br from-white/30 to-white/10 text-white text-3xl font-bold backdrop-blur-sm">
                {user?.name?.charAt(0) || 'م'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="text-xl font-bold">{user?.name}</h3>
              <p className="text-emerald-100">{roleLabel}</p>
              <p className="text-emerald-200 text-sm mt-1" dir="ltr">{user?.email}</p>
              {/* عضو منذ - Member since */}
              <p className="text-emerald-200/80 text-xs mt-1 flex items-center gap-1">
                <CalendarDays className="w-3 h-3" />
                عضو منذ {memberSince}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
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
                  تعديل
                </Button>
              </div>
              {/* العيادات المتاحة - Accessible clinics count */}
              <div className="text-emerald-200/80 text-xs flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                {clinicsCount} عيادة متاحة
              </div>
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

      {/* Quick Settings Grid - Enhanced with new cards */}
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
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold">الأمان</h3>
              <p className="text-sm text-muted-foreground mt-1">تغيير كلمة المرور الخاصة بك للحفاظ على أمان حسابك</p>
            </div>
            <ArrowLeft className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0 mt-1" />
          </CardContent>
        </Card>

        {/* Security & Privacy Card - New */}
        <Card className="card-hover-lift group border-l-4 border-l-rose-500 dark:border-l-rose-400">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Shield className="w-6 h-6 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold">الأمان والخصوصية</h3>
              <p className="text-sm text-muted-foreground mt-1">
                آخر تغيير لكلمة المرور: {lastPasswordChangeDate}
              </p>
            </div>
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
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold">الإشعارات</h3>
              <p className="text-sm text-muted-foreground mt-1">عرض وإدارة إشعارات النظام</p>
            </div>
            <ArrowLeft className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0 mt-1" />
          </CardContent>
        </Card>

        {/* Language Card - New */}
        <Card className="card-hover-lift group border-l-4 border-l-indigo-500 dark:border-l-indigo-400">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Globe className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold">اللغة</h3>
              <p className="text-sm text-muted-foreground mt-1">العربية — لغة واجهة المستخدم الحالية</p>
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="card-hover-lift group border-l-4 border-l-purple-500 dark:border-l-purple-400">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Palette className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold">المظهر</h3>
              <p className="text-sm text-muted-foreground mt-1">الوضع الداكن / الفاتح — استخدم زر التبديل في الشريط العلوي</p>
            </div>
            <ArrowLeft className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors shrink-0 mt-1" />
          </CardContent>
        </Card>

        {/* Database Card - Enhanced with counts */}
        <Card className="card-hover-lift group border-l-4 border-l-sky-500 dark:border-l-sky-400">
          <CardContent className="p-5">
            <div className="flex items-start gap-4 mb-3">
              <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <Database className="w-6 h-6 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold">قاعدة البيانات</h3>
                <p className="text-sm text-muted-foreground mt-0.5">عدد السجلات في كل جدول</p>
              </div>
            </div>
            {isDbStatsLoading ? (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 rounded" />
                ))}
              </div>
            ) : dbStats ? (
              <div className="grid grid-cols-4 gap-1.5">
                {dbStatItems.slice(0, 8).map((item) => (
                  <div key={item.label} className="text-center p-1.5 rounded-md bg-muted/50">
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-sm font-semibold">{item.count}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">غير متوفر</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Backup/Restore Section - SUPER_ADMIN only */}
      {user?.role === 'SUPER_ADMIN' && (
        <>
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-emerald-600" />
              النسخ الاحتياطي والاستعادة
            </h3>
            <p className="text-sm text-muted-foreground mt-1">تصدير واستيراد بيانات النظام بالكامل</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Backup Card */}
            <Card className="card-hover-lift group border-l-4 border-l-emerald-500 dark:border-l-emerald-400">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <Download className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold">نسخ احتياطي</h3>
                    <p className="text-sm text-muted-foreground mt-1">تصدير جميع البيانات كملف JSON</p>
                    {lastBackupDate && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        آخر نسخة: {new Date(lastBackupDate).toLocaleDateString('ar', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  className="w-full mt-4 gap-2 bg-emerald-600 hover:bg-emerald-700"
                  onClick={handleBackup}
                  disabled={isBackingUp}
                >
                  {isBackingUp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري التصدير...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      تصدير النسخة الاحتياطية
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Restore Card */}
            <Card className="card-hover-lift group border-l-4 border-l-orange-500 dark:border-l-orange-400">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold">استعادة البيانات</h3>
                    <p className="text-sm text-muted-foreground mt-1">استيراد بيانات من ملف JSON احتياطي</p>
                    <p className="text-xs text-orange-600 dark:text-orange-400 mt-2 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      تحذير: سيتم استبدال جميع البيانات الحالية
                    </p>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleRestoreFileSelect}
                />
                <Button
                  className="w-full mt-4 gap-2 bg-orange-600 hover:bg-orange-700"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isRestoring}
                >
                  {isRestoring ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري الاستعادة...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      استعادة من نسخة احتياطية
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Backup History Card */}
          <Card className="shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/20 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm">تاريخ النسخ الاحتياطي</h3>
                  {lastBackupDate ? (
                    <p className="text-sm text-muted-foreground">
                      آخر نسخة احتياطية: {new Date(lastBackupDate).toLocaleDateString('ar', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">لم يتم إنشاء نسخة احتياطية بعد</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Data Statistics Section - SUPER_ADMIN only */}
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Activity className="w-5 h-5 text-teal-600" />
              إحصائيات البيانات
            </h3>
            <p className="text-sm text-muted-foreground mt-1">ملخص سجلات النظام</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {dataStatsItems.map((item) => {
              const c = colorMap[item.color]
              const Icon = item.icon
              return (
                <Card key={item.label} className="shadow-sm overflow-hidden">
                  <div className={`h-1 bg-gradient-to-l ${c.gradient}`} />
                  <CardContent className="p-4 text-center">
                    <div className={`w-10 h-10 rounded-xl ${c.bg} ${c.darkBg} flex items-center justify-center mx-auto mb-2`}>
                      <Icon className={`w-5 h-5 ${c.text} ${c.darkText}`} />
                    </div>
                    <p className="text-2xl font-bold tabular-nums">{item.count}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {/* Hidden file input for restore */}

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

      {/* Restore Confirmation AlertDialog */}
      <AlertDialog open={restoreConfirmOpen} onOpenChange={setRestoreConfirmOpen}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              تأكيد استعادة البيانات
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p className="font-semibold text-orange-600 dark:text-orange-400">
                تحذير: هذا الإجراء سيؤدي إلى استبدال جميع البيانات الحالية!
              </p>
              <p>
                سيتم حذف جميع البيانات الموجودة واستبدالها بالبيانات من الملف المحدد. هذا الإجراء لا يمكن التراجع عنه.
              </p>
              <p className="text-sm">
                تأكد من إنشاء نسخة احتياطية للبيانات الحالية قبل المتابعة.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setRestoreConfirmOpen(false)
                setPendingRestoreFile(null)
              }}
            >
              إلغاء
            </Button>
            <Button
              className="bg-orange-600 hover:bg-orange-700 gap-2"
              onClick={handleRestoreConfirm}
            >
              <AlertTriangle className="w-4 h-4" />
              نعم، استعادة البيانات
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
