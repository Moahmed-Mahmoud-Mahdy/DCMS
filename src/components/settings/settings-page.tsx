'use client'

import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { User, Lock, Building2, Mail, Phone } from 'lucide-react'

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
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-2xl font-bold">الإعدادات</h2>

      {/* Profile Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-600" />
            الملف الشخصي
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 mb-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-emerald-100 text-emerald-700 text-2xl font-bold">
                {user?.name?.charAt(0) || 'م'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-lg font-semibold">{user?.name}</h3>
              <p className="text-sm text-muted-foreground">{roleLabel}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" />
                البريد الإلكتروني
              </Label>
              <Input value={user?.email || ''} disabled dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" />
                الهاتف
              </Label>
              <Input value={user?.phone || 'غير محدد'} disabled />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                الدور
              </Label>
              <Input value={roleLabel} disabled />
            </div>
            {currentClinicId && (
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  العيادة
                </Label>
                <Input value={currentClinicId} disabled />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-600" />
            الأمان
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            قم بتغيير كلمة المرور الخاصة بك للحفاظ على أمان حسابك
          </p>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => navigate('change-password')}
          >
            <Lock className="w-4 h-4 ml-1" />
            تغيير كلمة المرور
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
