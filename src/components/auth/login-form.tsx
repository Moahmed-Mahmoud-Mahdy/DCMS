'use client'

import { useState } from 'react'
import { useLogin } from '@/hooks/use-auth'
import { useNavigationStore } from '@/stores/navigation-store'
import { useLanguageStore } from '@/stores/language-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Stethoscope, Mail, Lock, Loader2, AlertCircle, ChevronDown, ChevronUp, Heart, CalendarDays, SmilePlus, BarChart3, Shield, CalendarPlus } from 'lucide-react'

const featureKeys = [
  {
    icon: CalendarDays,
    titleKey: 'login.feature.appointmentManagement',
    descriptionKey: 'login.feature.appointmentManagementDesc',
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-800/30',
  },
  {
    icon: SmilePlus,
    titleKey: 'login.feature.dentalChart',
    descriptionKey: 'login.feature.dentalChartDesc',
    iconBg: 'bg-teal-100 dark:bg-teal-900/30',
    iconColor: 'text-teal-600 dark:text-teal-400',
    border: 'border-teal-200 dark:border-teal-800/30',
  },
  {
    icon: BarChart3,
    titleKey: 'login.feature.financialReports',
    descriptionKey: 'login.feature.financialReportsDesc',
    iconBg: 'bg-cyan-100 dark:bg-cyan-900/30',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
    border: 'border-cyan-200 dark:border-cyan-800/30',
  },
  {
    icon: Shield,
    titleKey: 'login.feature.permissionsSystem',
    descriptionKey: 'login.feature.permissionsSystemDesc',
    iconBg: 'bg-amber-100 dark:bg-amber-900/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-200 dark:border-amber-800/30',
  },
]

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showDemo, setShowDemo] = useState(false)
  const loginMutation = useLogin()
  const { t, dir } = useLanguageStore()

  const features = featureKeys.map(f => ({
    ...f,
    title: t(f.titleKey),
    description: t(f.descriptionKey),
  }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    loginMutation.mutate({ email, password })
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-gray-950 dark:via-emerald-950 dark:to-gray-950 p-4" dir={dir}>
      {/* Animated gradient background with moving colors */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-200/40 dark:bg-emerald-800/20 rounded-full blur-3xl animate-gradient-orb" style={{ animationDelay: '0s' }} />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-200/40 dark:bg-teal-800/20 rounded-full blur-3xl animate-gradient-orb" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-cyan-200/30 dark:bg-cyan-800/15 rounded-full blur-3xl animate-gradient-orb" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 right-1/3 w-72 h-72 bg-emerald-300/20 dark:bg-emerald-900/15 rounded-full blur-3xl animate-gradient-orb" style={{ animationDelay: '3s' }} />
      </div>

      {/* Floating dental shapes - decorative pattern */}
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
        {/* Small circles pattern with varying opacity */}
        <div className="absolute top-[60%] right-[20%] w-3 h-3 rounded-full bg-emerald-400/20 animate-float-slow" />
        <div className="absolute top-[15%] left-[30%] w-2 h-2 rounded-full bg-teal-400/20 animate-float-fast" />
        <div className="absolute bottom-[15%] left-[40%] w-4 h-4 rounded-full bg-cyan-400/15 animate-float-medium" />
        <div className="absolute top-[45%] right-[5%] w-2.5 h-2.5 rounded-full bg-emerald-300/25 animate-float-medium" />
        <div className="absolute top-[75%] left-[18%] w-3.5 h-3.5 rounded-full bg-teal-300/15 animate-float-slow" />
        <div className="absolute top-[5%] right-[45%] w-2 h-2 rounded-full bg-cyan-400/20 animate-float-fast" />
        <div className="absolute bottom-[45%] right-[12%] w-5 h-5 rounded-full bg-emerald-400/10 animate-float-slow" />
        <div className="absolute top-[85%] left-[55%] w-2 h-2 rounded-full bg-teal-300/20 animate-float-medium" />
        <div className="absolute top-[50%] left-[5%] w-3 h-3 rounded-full bg-cyan-300/15 animate-float-fast" />
        {/* Medium decorative circles */}
        <div className="absolute top-[25%] right-[35%] w-6 h-6 rounded-full bg-emerald-200/10 dark:bg-emerald-700/10 animate-float-slow" />
        <div className="absolute bottom-[30%] left-[25%] w-8 h-8 rounded-full bg-teal-200/10 dark:bg-teal-700/10 animate-float-medium" />
        {/* Dental-themed ring shapes */}
        <div className="absolute top-[70%] right-[30%] w-5 h-5 rounded-full border border-emerald-300/20 dark:border-emerald-700/15 animate-float-fast" />
        <div className="absolute top-[20%] left-[20%] w-4 h-4 rounded-full border border-teal-300/15 dark:border-teal-700/10 animate-float-slow" />
      </div>

      {/* Main content - two column on desktop */}
      <div className="w-full max-w-5xl relative z-10 flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
        {/* Feature Showcase - Left side on desktop, below on mobile */}
        <div className="w-full lg:w-1/2 hidden lg:block animate-fade-in-up">
          <div className="text-center lg:text-right mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xl shadow-emerald-500/25 mb-4">
              <Stethoscope className="w-9 h-9 text-white" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-400 bg-clip-text text-transparent">
              DCMS
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">{t('brand.name')}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className={`p-4 rounded-xl bg-white/60 dark:bg-gray-900/50 backdrop-blur-lg border ${feature.border} hover:shadow-xl hover:-translate-y-1.5 hover:scale-[1.03] transition-all duration-300 cursor-default animate-fade-in-up group`}
                style={{ animationDelay: `${0.15 + index * 0.1}s` }}
              >
                <div className={`w-10 h-10 rounded-lg ${feature.iconBg} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className={`w-5 h-5 ${feature.iconColor}`} />
                </div>
                <h3 className="font-semibold text-sm mb-1">{feature.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Login Form - Right side on desktop */}
        <div className="w-full lg:w-1/2 max-w-md">
          {/* Mobile branding */}
          <div className="text-center mb-8 animate-fade-in-up lg:hidden">
            <div className="relative inline-block">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xl shadow-emerald-500/25 mb-4">
                <Stethoscope className="w-11 h-11 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-gray-800 shadow-md flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-emerald-500">
                  <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
                </svg>
              </div>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-400 bg-clip-text text-transparent">
              DCMS
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">{t('brand.name')}</p>
          </div>

          {/* Desktop branding inside form area */}
          <div className="text-center mb-6 animate-fade-in-up hidden lg:block" style={{ animationDelay: '0.05s' }}>
            <div className="relative inline-block">
              <div className="absolute -top-1 -left-1 w-6 h-6 rounded-full bg-white dark:bg-gray-800 shadow-md flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-emerald-500">
                  <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Dental tooth SVG decoration near login form */}
          <div className="flex justify-center mb-2 animate-fade-in-up" style={{ animationDelay: '0.05s' }}>
            <div className="relative">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-emerald-400 dark:text-emerald-600">
                <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 dark:bg-emerald-500 animate-pulse" />
            </div>
          </div>

          {/* Login Card - glass morphism */}
          <Card className="shadow-2xl border-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <CardHeader className="pb-4">
              <h2 className="text-xl font-semibold text-center">{t('login.title')}</h2>
              <p className="text-sm text-muted-foreground text-center">{t('login.subtitle')}</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {loginMutation.isError && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 text-sm animate-fade-in-up">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {loginMutation.error?.message || t('login.loginFailed')}
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">{t('login.emailLabel')}</Label>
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
                    <Label htmlFor="password">{t('login.passwordLabel')}</Label>
                    <span className="text-xs text-muted-foreground">
                      {t('login.forgotPassword')}
                    </span>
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

                {/* Remember me checkbox */}
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked === true)}
                    className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                  />
                  <Label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer select-none">
                    {t('login.rememberMe')}
                  </Label>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:shadow-emerald-500/40"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                      {t('login.loggingIn')}
                    </>
                  ) : (
                    t('login.title')
                  )}
                </Button>
              </form>

              {/* Online booking link */}
              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                  onClick={() => useNavigationStore.getState().navigate('booking')}
                >
                  <CalendarPlus className="w-4 h-4" />
                  {t('login.onlineBooking')}
                </Button>
              </div>

              {/* Demo credentials - collapsible */}
              <div className="mt-6">
                <button
                  type="button"
                  className="flex items-center justify-between w-full text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                  onClick={() => setShowDemo(!showDemo)}
                >
                  <span className="font-medium">{t('login.demoAccounts')}</span>
                  {showDemo ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {showDemo && (
                  <div className="mt-3 p-3 bg-gray-50/80 dark:bg-gray-800/50 backdrop-blur-sm rounded-lg border text-xs space-y-1.5 animate-fade-in-up">
                    {[
                      { role: t('roles.superAdmin'), email: 'admin@dcms.com', pass: 'admin123', color: 'hover:bg-emerald-50 dark:hover:bg-emerald-900/20', dot: 'bg-emerald-500' },
                      { role: t('roles.doctor'), email: 'doctor@dcms.com', pass: 'doctor123', color: 'hover:bg-teal-50 dark:hover:bg-teal-900/20', dot: 'bg-teal-500' },
                      { role: t('roles.employee'), email: 'receptionist@dcms.com', pass: 'employee123', color: 'hover:bg-cyan-50 dark:hover:bg-cyan-900/20', dot: 'bg-cyan-500' },
                    ].map((demo) => (
                      <button
                        key={demo.email}
                        type="button"
                        className={`flex items-center justify-between w-full px-2 py-1.5 rounded-md text-gray-600 dark:text-gray-400 ${demo.color} transition-colors cursor-pointer`}
                        onClick={() => { setEmail(demo.email); setPassword(demo.pass) }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${demo.dot}`} />
                          {demo.role}
                        </span>
                        <span dir="ltr" className="font-mono text-[11px]">{demo.email}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Footer text with Powered by DCMS */}
          <div className="text-center mt-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <p className="text-xs text-gray-400 dark:text-gray-500">{t('brand.copyright')}</p>
            <p className="text-[10px] text-gray-300 dark:text-gray-600 mt-1 flex items-center justify-center gap-1">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="text-emerald-400 dark:text-emerald-600">
                <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
              </svg>
              Powered by DCMS
            </p>
          </div>
        </div>

        {/* Mobile Feature Showcase - Below login on mobile */}
        <div className="w-full lg:hidden animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          <div className="grid grid-cols-2 gap-3">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className={`p-3 rounded-xl bg-white/60 dark:bg-gray-900/50 backdrop-blur-lg border ${feature.border} hover:shadow-md transition-all duration-300`}
                style={{ animationDelay: `${0.3 + index * 0.08}s` }}
              >
                <div className={`w-8 h-8 rounded-lg ${feature.iconBg} flex items-center justify-center mb-2`}>
                  <feature.icon className={`w-4 h-4 ${feature.iconColor}`} />
                </div>
                <h3 className="font-semibold text-xs mb-0.5">{feature.title}</h3>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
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
        @keyframes gradient-orb {
          0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.4; }
          25% { transform: translate(30px, -20px) scale(1.1); opacity: 0.6; }
          50% { transform: translate(-20px, 30px) scale(0.9); opacity: 0.3; }
          75% { transform: translate(20px, 20px) scale(1.05); opacity: 0.5; }
        }
        .animate-float-slow { animation: float-slow 6s ease-in-out infinite; }
        .animate-float-medium { animation: float-medium 4s ease-in-out infinite; }
        .animate-float-fast { animation: float-fast 3s ease-in-out infinite; }
        .animate-fade-in-up { animation: fade-in-up 0.6s ease-out both; }
        .animate-gradient-orb { animation: gradient-orb 8s ease-in-out infinite; }
      `}</style>
    </div>
  )
}
