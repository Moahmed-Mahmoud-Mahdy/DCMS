'use client'

import { useState, useMemo } from 'react'
import { useChangePassword } from '@/hooks/use-auth'
import { useNavigationStore } from '@/stores/navigation-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Lock, Loader2, CheckCircle2, ArrowRight, Eye, EyeOff, Check, X, Stethoscope, Settings, Shield } from 'lucide-react'

// Password strength calculator
function getPasswordStrength(password: string) {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\\/~`]/.test(password),
  }
  const score = Object.values(checks).filter(Boolean).length
  let level: 'weak' | 'medium' | 'strong' = 'weak'
  let label = 'ضعيفة'
  let color = 'bg-red-500'
  let progressColor = '[&>div]:bg-red-500'
  let textColor = 'text-red-600 dark:text-red-400'

  if (score >= 4) {
    level = 'strong'
    label = 'قوية'
    color = 'bg-emerald-500'
    progressColor = '[&>div]:bg-emerald-500'
    textColor = 'text-emerald-600 dark:text-emerald-400'
  } else if (score >= 3) {
    level = 'medium'
    label = 'متوسطة'
    color = 'bg-amber-500'
    progressColor = '[&>div]:bg-amber-500'
    textColor = 'text-amber-600 dark:text-amber-400'
  } else if (score >= 2) {
    level = 'medium'
    label = 'متوسطة'
    color = 'bg-amber-500'
    progressColor = '[&>div]:bg-amber-500'
    textColor = 'text-amber-600 dark:text-amber-400'
  }

  return { score, level, label, color, progressColor, textColor, checks }
}

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const navigate = useNavigationStore((s) => s.navigate)
  const changePasswordMutation = useChangePassword()

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (newPassword.length < 8) {
      setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('كلمة المرور الجديدة غير متطابقة')
      return
    }

    if (strength.score < 2) {
      setError('كلمة المرور ضعيفة جداً. يرجى استخدام كلمة مرور أقوى')
      return
    }

    changePasswordMutation.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword('')
          setNewPassword('')
          setConfirmPassword('')
          setShowSuccess(true)
          setTimeout(() => setShowSuccess(false), 5000)
        },
        onError: (err) => {
          setError(err.message || 'فشل تغيير كلمة المرور')
        },
      }
    )
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-gray-950 dark:via-emerald-950 dark:to-gray-950 p-4"
      dir="rtl"
    >
      {/* Animated gradient background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-200/40 dark:bg-emerald-800/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-200/40 dark:bg-teal-800/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-cyan-200/30 dark:bg-cyan-800/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Lock Icon Header */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="relative inline-block">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xl shadow-emerald-500/25 mb-4">
              <Shield className="w-11 h-11 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-gray-800 shadow-md flex items-center justify-center">
              <Lock className="w-3 h-3 text-emerald-500" />
            </div>
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-400 bg-clip-text text-transparent">
            تغيير كلمة المرور
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">أدخل كلمة المرور الحالية والجديدة</p>
        </div>

        {/* Card */}
        <Card className="shadow-2xl border-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            {/* Success Message */}
            {showSuccess && changePasswordMutation.isSuccess && (
              <div className="flex items-center gap-2 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-700 dark:text-emerald-400 text-sm mb-4 animate-fade-in-up">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="font-medium">تم تغيير كلمة المرور بنجاح</span>
              </div>
            )}

            {/* Error Message */}
            {(error || changePasswordMutation.isError) && (
              <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 text-sm mb-4 animate-fade-in-up">
                <X className="w-4 h-4 shrink-0" />
                <span>{error || changePasswordMutation.error?.message || 'حدث خطأ أثناء تغيير كلمة المرور'}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Current Password */}
              <div className="space-y-2">
                <Label htmlFor="currentPassword" className="text-sm font-medium">
                  كلمة المرور الحالية
                </Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="currentPassword"
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="pr-9 pl-9 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
                    required
                    dir="ltr"
                  />
                  <button
                    type="button"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    tabIndex={-1}
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-sm font-medium">
                  كلمة المرور الجديدة
                </Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pr-9 pl-9 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
                    required
                    dir="ltr"
                  />
                  <button
                    type="button"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    tabIndex={-1}
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {newPassword && (
                  <div className="space-y-2 animate-fade-in-up">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">قوة كلمة المرور</span>
                      <span className={`text-xs font-semibold ${strength.textColor}`}>
                        {strength.label}
                      </span>
                    </div>
                    <Progress
                      value={strength.score * 25}
                      className={`h-2 ${strength.progressColor}`}
                    />
                    {/* Requirements Checklist */}
                    <div className="grid grid-cols-2 gap-1.5 mt-2">
                      <RequirementCheck
                        checked={strength.checks.length}
                        label="8 أحرف على الأقل"
                      />
                      <RequirementCheck
                        checked={strength.checks.uppercase}
                        label="حرف كبير"
                      />
                      <RequirementCheck
                        checked={strength.checks.number}
                        label="رقم"
                      />
                      <RequirementCheck
                        checked={strength.checks.special}
                        label="رمز خاص"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-medium">
                  تأكيد كلمة المرور الجديدة
                </Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pr-9 pl-9 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
                    required
                    dir="ltr"
                  />
                  <button
                    type="button"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {confirmPassword && newPassword && (
                  <div className="flex items-center gap-1.5 mt-1">
                    {newPassword === confirmPassword ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-xs text-emerald-600 dark:text-emerald-400">متطابقة</span>
                      </>
                    ) : (
                      <>
                        <X className="w-3.5 h-3.5 text-red-500" />
                        <span className="text-xs text-red-600 dark:text-red-400">غير متطابقة</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:shadow-emerald-500/40"
                disabled={changePasswordMutation.isPending}
              >
                {changePasswordMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 ml-2" />
                    حفظ التغييرات
                  </>
                )}
              </Button>
            </form>

            {/* Back to Settings Link */}
            <div className="mt-6 text-center">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium transition-colors"
                onClick={() => navigate('settings')}
              >
                <ArrowRight className="w-4 h-4" />
                العودة للإعدادات
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Footer text */}
        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          © 2025 DCMS - نظام إدارة عيادات الأسنان
        </p>
      </div>

      <style jsx>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fade-in-up 0.5s ease-out both; }
      `}</style>
    </div>
  )
}

// Requirement Check component
function RequirementCheck({ checked, label }: { checked: boolean; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {checked ? (
        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
      ) : (
        <X className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0" />
      )}
      <span className={`text-xs ${checked ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
        {label}
      </span>
    </div>
  )
}
