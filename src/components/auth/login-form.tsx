'use client'

import { useState } from 'react'
import { useLogin } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Stethoscope, Mail, Lock, Loader2, AlertCircle, ChevronDown, ChevronUp, Heart } from 'lucide-react'

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showDemo, setShowDemo] = useState(false)
  const loginMutation = useLogin()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    loginMutation.mutate({ email, password })
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-gray-950 dark:via-emerald-950 dark:to-gray-950 p-4" dir="rtl">
      {/* Animated gradient background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-200/40 dark:bg-emerald-800/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-200/40 dark:bg-teal-800/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-cyan-200/30 dark:bg-cyan-800/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* Floating dental shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Tooth icon floating 1 */}
        <div className="absolute top-[10%] right-[15%] animate-float-slow opacity-20 dark:opacity-10">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor" className="text-emerald-600">
            <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
          </svg>
        </div>
        {/* Tooth icon floating 2 */}
        <div className="absolute bottom-[20%] left-[10%] animate-float-medium opacity-15 dark:opacity-8">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" className="text-teal-500">
            <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
          </svg>
        </div>
        {/* Stethoscope floating */}
        <div className="absolute top-[30%] left-[8%] animate-float-fast opacity-10 dark:opacity-5">
          <Stethoscope className="w-10 h-10 text-emerald-500" />
        </div>
        {/* Heart floating */}
        <div className="absolute bottom-[35%] right-[8%] animate-float-medium opacity-10 dark:opacity-5">
          <Heart className="w-8 h-8 text-rose-400" />
        </div>
        {/* Circle shapes */}
        <div className="absolute top-[60%] right-[20%] w-3 h-3 rounded-full bg-emerald-400/20 animate-float-slow" />
        <div className="absolute top-[15%] left-[30%] w-2 h-2 rounded-full bg-teal-400/20 animate-float-fast" />
        <div className="absolute bottom-[15%] left-[40%] w-4 h-4 rounded-full bg-cyan-400/15 animate-float-medium" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Branding - entrance animation */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="relative inline-block">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xl shadow-emerald-500/25 mb-4">
              <Stethoscope className="w-11 h-11 text-white" />
            </div>
            {/* Tooth decoration */}
            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-gray-800 shadow-md flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-emerald-500">
                <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-400 bg-clip-text text-transparent">
            DCMS
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">نظام إدارة عيادات الأسنان</p>
        </div>

        {/* Login Card - glass morphism */}
        <Card className="shadow-2xl border-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <CardHeader className="pb-4">
            <h2 className="text-xl font-semibold text-center">تسجيل الدخول</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {loginMutation.isError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 text-sm animate-fade-in-up">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {loginMutation.error?.message || 'فشل تسجيل الدخول. تحقق من بيانات الاعتماد.'}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="example@dcms.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pr-9 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
                    required
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">كلمة المرور</Label>
                  <a href="#" className="text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 hover:underline">
                    نسيت كلمة المرور؟
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-9 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
                    required
                    dir="ltr"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:shadow-emerald-500/40"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    جاري تسجيل الدخول...
                  </>
                ) : (
                  'تسجيل الدخول'
                )}
              </Button>
            </form>

            {/* Demo credentials - collapsible */}
            <div className="mt-6">
              <button
                type="button"
                className="flex items-center justify-between w-full text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                onClick={() => setShowDemo(!showDemo)}
              >
                <span className="font-medium">حسابات تجريبية</span>
                {showDemo ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
              {showDemo && (
                <div className="mt-3 p-3 bg-gray-50/80 dark:bg-gray-800/50 backdrop-blur-sm rounded-lg border text-xs space-y-2 animate-fade-in-up">
                  <div className="flex items-center justify-between text-gray-600 dark:text-gray-400">
                    <span>مدير النظام</span>
                    <span dir="ltr" className="font-mono text-[11px]">admin@dcms.com / admin123</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600 dark:text-gray-400">
                    <span>طبيب</span>
                    <span dir="ltr" className="font-mono text-[11px]">doctor@dcms.com / doctor123</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600 dark:text-gray-400">
                    <span>موظف</span>
                    <span dir="ltr" className="font-mono text-[11px]">receptionist@dcms.com / employee123</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Footer text */}
        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          © 2025 DCMS - نظام إدارة عيادات الأسنان
        </p>
      </div>

      <style jsx>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        @keyframes float-medium {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(-5deg); }
        }
        @keyframes float-fast {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-float-slow { animation: float-slow 6s ease-in-out infinite; }
        .animate-float-medium { animation: float-medium 4s ease-in-out infinite; }
        .animate-float-fast { animation: float-fast 3s ease-in-out infinite; }
        .animate-fade-in-up { animation: fade-in-up 0.6s ease-out both; }
      `}</style>
    </div>
  )
}
