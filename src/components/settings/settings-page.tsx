'use client'

import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { User, Lock, Building2, Mail, Phone, Shield, Clock, Globe, Palette, Bell, Database } from 'lucide-react'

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
  const { user, currentClinicId } = useAuthStore()
  const navigate = useNavigationStore((s) => s.navigate)

  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'مدير النظام'
      : user?.role === 'DOCTOR'
        ? 'طبيب'
        : 'موظف'

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold">الإعدادات</h2>
        <p className="text-sm text-muted-foreground mt-1">إدارة حسابك وتفضيلات النظام</p>
      </div>

      {/* Profile Info */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-l from-emerald-500 to-teal-600 p-6 text-white">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20 border-4 border-white/30 shadow-lg">
              <AvatarFallback className="bg-white/20 text-white text-3xl font-bold backdrop-blur-sm">
                {user?.name?.charAt(0) || 'م'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-xl font-bold">{user?.name}</h3>
              <p className="text-emerald-100">{roleLabel}</p>
              <p className="text-emerald-200 text-sm mt-1" dir="ltr">{user?.email}</p>
            </div>
            <Badge className="mr-auto bg-white/20 text-white border-0 backdrop-blur-sm hover:bg-white/30">
              {user?.role === 'SUPER_ADMIN' ? 'وصول كامل' : user?.role === 'DOCTOR' ? 'وصول طبيب' : 'وصول محدود'}
            </Badge>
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

      {/* Quick Settings Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Security */}
        <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => navigate('change-password')}>
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Lock className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">الأمان</h3>
              <p className="text-sm text-muted-foreground mt-1">تغيير كلمة المرور الخاصة بك للحفاظ على أمان حسابك</p>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => navigate('notifications')}>
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Bell className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">الإشعارات</h3>
              <p className="text-sm text-muted-foreground mt-1">عرض وإدارة إشعارات النظام</p>
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="hover:shadow-md transition-shadow group">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Palette className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">المظهر</h3>
              <p className="text-sm text-muted-foreground mt-1">الوضع الداكن / الفاتح — استخدم زر التبديل في الشريط العلوي</p>
            </div>
          </CardContent>
        </Card>

        {/* System Info */}
        <Card className="hover:shadow-md transition-shadow group">
          <CardContent className="p-5 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Database className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">معلومات النظام</h3>
              <p className="text-sm text-muted-foreground mt-1">الإصدار 1.0.0 — نظام إدارة عيادات الأسنان</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
