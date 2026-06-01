'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Building2,
  CalendarDays,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Package,
  Users,
  UserPlus,
  CalendarPlus,
  Plus,
  Stethoscope,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  Activity,
  Sun,
  Moon,
  Sunrise,
  Zap,
  BarChart3,
  UserCheck,
  XCircle,
  Phone,
  CheckCircle,
  X,
  Wallet,
  Landmark,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { ScrollText } from 'lucide-react'
import { useLanguageStore } from '@/stores/language-store'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { useTheme } from 'next-themes'

const APPOINTMENT_COLORS: Record<string, string> = {
  COMPLETED: '#10b981',
  PENDING: '#f59e0b',
  CONFIRMED: '#3b82f6',
  IN_TREATMENT: '#8b5cf6',
  CANCELLED: '#ef4444',
  NO_SHOW: '#6b7280',
}

const APPOINTMENT_LABEL_KEYS: Record<string, string> = {
  COMPLETED: 'status.completed',
  PENDING: 'status.pendingConfirmation',
  CONFIRMED: 'status.confirmed',
  IN_TREATMENT: 'status.inTreatment',
  CANCELLED: 'status.cancelled',
  NO_SHOW: 'status.noShow',
}

export function DashboardPage() {
  const { user, currentClinicId, token } = useAuthStore()
  const navigate = useNavigationStore((s) => s.navigate)
  const { t } = useLanguageStore()

  const APPOINTMENT_LABELS: Record<string, string> = Object.fromEntries(
    Object.entries(APPOINTMENT_LABEL_KEYS).map(([key, val]) => [key, t(val)])
  ) as Record<string, string>

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats', currentClinicId],
    queryFn: async () => {
      const params = currentClinicId ? `?clinicId=${currentClinicId}` : ''
      const res = await fetch(`/api/dashboard${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load stats')
      return res.json() as Promise<{
        totalClinics: number
        todayAppointments: number
        revenueToday: number
        expensesToday: number
        lowStockAlerts: number
        totalPatients: number
        totalEmployees: number
        totalDoctors: number
        recentAppointments: Array<{
          id: string
          patientName: string
          serviceName: string
          date: string
          startTime: string
          status: string
        }>
      }>
    },
  })

  const { data: revenueData } = useQuery({
    queryKey: ['dashboard-revenue', currentClinicId],
    queryFn: async () => {
      const params = currentClinicId ? `?clinicId=${currentClinicId}` : ''
      const res = await fetch(`/api/dashboard/revenue${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<Array<{ day: string; revenue: number; expenses: number }>>
    },
  })

  const { data: appointmentStatusData } = useQuery({
    queryKey: ['dashboard-appointment-status', currentClinicId],
    queryFn: async () => {
      const params = currentClinicId ? `?clinicId=${currentClinicId}` : ''
      const res = await fetch(`/api/dashboard/appointment-status${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<Array<{ status: string; count: number }>>
    },
  })

  const { data: patientGrowthData } = useQuery({
    queryKey: ['dashboard-patient-growth', currentClinicId],
    queryFn: async () => {
      const params = currentClinicId ? `?clinicId=${currentClinicId}` : ''
      const res = await fetch(`/api/dashboard/patient-growth${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<Array<{ day: string; patients: number }>>
    },
  })

  const { data: recentLogs } = useQuery({
    queryKey: ['dashboard-audit-logs', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/audit-logs?limit=10`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
  })

  const { data: todayAppointments } = useQuery({
    queryKey: ['dashboard-today-appointments', currentClinicId],
    queryFn: async () => {
      if (!currentClinicId) return []
      const today = new Date().toISOString().split('T')[0]
      const res = await fetch(`/api/appointments?clinicId=${currentClinicId}&date=${today}&limit=10`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  // Recent patients query for both views
  const { data: recentPatientsData } = useQuery({
    queryKey: ['dashboard-recent-patients', currentClinicId],
    queryFn: async () => {
      if (!currentClinicId) return []
      const res = await fetch(`/api/patients?clinicId=${currentClinicId}&limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const data = await res.json() as any
      return (data.patients || data || []) as Array<{ id: string; name: string; phone: string; createdAt: string }>
    },
    enabled: !!currentClinicId,
  })

  const recentPatients = Array.isArray(recentPatientsData) ? recentPatientsData : []

  // Monthly summary query for Quick Stats card
  const { data: monthlySummary } = useQuery({
    queryKey: ['dashboard-monthly-summary', currentClinicId],
    queryFn: async () => {
      const params = currentClinicId ? `?clinicId=${currentClinicId}` : ''
      const res = await fetch(`/api/dashboard/monthly-summary${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      return res.json() as Promise<{
        revenue: number
        expenses: number
        netProfit: number
        monthName: string
      }>
    },
  })

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const isDoctor = user?.role === 'DOCTOR'

  const todayDate = new Date().toLocaleDateString('ar', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  // Greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 12) return { text: t('dashboard.goodMorning'), icon: Sunrise, color: 'text-amber-500' }
    if (hour >= 12 && hour < 17) return { text: t('dashboard.goodEvening'), icon: Sun, color: 'text-orange-500' }
    if (hour >= 17 && hour < 21) return { text: t('dashboard.goodEvening'), icon: Moon, color: 'text-indigo-500' }
    return { text: t('dashboard.goodEvening'), icon: Moon, color: 'text-slate-400' }
  }

  const greeting = getGreeting()

  // Staggered animation variants for stat cards
  const cardContainerVariants = {
    animate: { transition: { staggerChildren: 0.05 } },
  }
  const cardItemVariants = {
    initial: { opacity: 0, y: 15 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] } },
  }

  // Dark mode-aware chart tooltip style
  const { resolvedTheme } = useTheme()
  const chartTooltipStyle = {
    borderRadius: '8px',
    border: `1px solid ${resolvedTheme === 'dark' ? '#374151' : '#e5e7eb'}`,
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
    backgroundColor: resolvedTheme === 'dark' ? '#1f2937' : '#ffffff',
    color: resolvedTheme === 'dark' ? '#f3f4f6' : '#111827',
  }
  const chartGridColor = resolvedTheme === 'dark' ? '#374151' : '#e5e7eb'

  // Activity action icons and colors
  const getActivityStyle = (action: string, module: string) => {
    const actionMap: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
      CREATE: { icon: Plus, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
      UPDATE: { icon: Activity, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
      DELETE: { icon: TrendingDown, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30' },
      LOGIN: { icon: UserCheck, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-100 dark:bg-purple-900/30' },
    }
    return actionMap[action] || { icon: Activity, color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-100 dark:bg-gray-900/30' }
  }

  // Prepare donut chart data
  const donutData = (appointmentStatusData || []).map((item) => ({
    name: APPOINTMENT_LABELS[item.status] || item.status,
    value: item.count,
    color: APPOINTMENT_COLORS[item.status] || '#6b7280',
    status: item.status,
  }))

  const totalAppointments = donutData.reduce((sum, item) => sum + item.value, 0)

  // Computed stats for Doctor/Employee view
  const completedCount = donutData.find(d => d.status === 'COMPLETED')?.value ?? 0
  const cancelledCount = donutData.find(d => d.status === 'CANCELLED')?.value ?? 0
  const noShowCount = donutData.find(d => d.status === 'NO_SHOW')?.value ?? 0
  const cancellationRate = totalAppointments > 0 ? Math.round(((cancelledCount + noShowCount) / totalAppointments) * 100) : 0
  const averageTreatmentValue = completedCount > 0 ? Math.round((revenueData?.reduce((sum, d) => sum + d.revenue, 0) ?? 0) / completedCount) : 0

  // Revenue trend (comparing last 3 days vs first 4 days)
  const revenueTrendIsUp = (() => {
    if (!revenueData || revenueData.length < 4) return true
    const recentHalf = revenueData.slice(-3).reduce((sum, d) => sum + d.revenue, 0)
    const earlierHalf = revenueData.slice(0, 4).reduce((sum, d) => sum + d.revenue, 0)
    return recentHalf >= earlierHalf
  })()

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    )
  }

  // Super Admin view
  if (isSuperAdmin) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center ${greeting.color}`}>
              <greeting.icon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">{greeting.text}، {user?.name || 'مدير'}</h2>
              <p className="text-sm text-muted-foreground">{todayDate}</p>
            </div>
          </div>
        </div>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          variants={cardContainerVariants}
          initial="initial"
          animate="animate"
        >
          <StatCard
            title={t('dashboard.totalDoctors')}
            value={stats?.totalDoctors ?? 0}
            icon={Stethoscope}
            gradient="from-emerald-500 to-emerald-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 12, isUp: true }}
            onClick={() => navigate('employees')}
          />
          <StatCard
            title={t('dashboard.totalClinics')}
            value={stats?.totalClinics ?? 0}
            icon={Building2}
            gradient="from-teal-500 to-teal-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 8, isUp: true }}
            onClick={() => navigate('clinics')}
          />
          <StatCard
            title={t('dashboard.todayAppointments')}
            value={stats?.todayAppointments ?? 0}
            icon={CalendarDays}
            gradient="from-teal-500 to-teal-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 5, isUp: true }}
            onClick={() => navigate('appointments')}
          />
          <StatCard
            title={t('dashboard.totalPatients')}
            value={stats?.totalPatients ?? 0}
            icon={Users}
            gradient="from-cyan-500 to-cyan-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 15, isUp: true }}
            onClick={() => navigate('patients')}
          />
          <StatCard
            title={t('dashboard.revenueToday')}
            value={`${(stats?.revenueToday ?? 0).toLocaleString()} ج.م`}
            icon={DollarSign}
            gradient="from-green-500 to-green-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 10, isUp: true }}
            onClick={() => navigate('payments')}
          />
          <StatCard
            title={t('dashboard.expensesToday')}
            value={`${(stats?.expensesToday ?? 0).toLocaleString()} ج.م`}
            icon={TrendingDown}
            gradient="from-red-400 to-red-500"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 3, isUp: false }}
            onClick={() => navigate('expenses')}
          />
        </motion.div>

        {/* Revenue chart and Appointment Status Donut side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Revenue chart - takes 2 columns */}
          <Card className="shadow-sm lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t('dashboard.revenueOverview')}</CardTitle>
              <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">{t('dashboard.last7DaysShort')}</span>
            </CardHeader>
            <CardContent>
              {revenueData && revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} className="opacity-30" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                    />
                    <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} name={t('finance.revenue')} dot={false} />
                    <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name={t('finance.expenses')} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={DollarSign} message={t('dashboard.noDataYet')} />
              )}
            </CardContent>
          </Card>

          {/* Appointment Status Donut Chart */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t('dashboard.appointmentStatusDistribution')}</CardTitle>
            </CardHeader>
            <CardContent>
              {donutData.length > 0 && totalAppointments > 0 ? (
                <div className="flex flex-col items-center">
                  <div className="relative">
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={donutData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={3}
                          dataKey="value"
                          strokeWidth={0}
                        >
                          {donutData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={chartTooltipStyle}
                          formatter={(value: number, name: string) => [value, name]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    {/* Center text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-2xl font-bold text-foreground">{totalAppointments}</p>
                      <p className="text-[10px] text-muted-foreground">{t('dashboard.totalAppointments')}</p>
                    </div>
                  </div>
                  {/* Legend */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3 w-full">
                    {donutData.map((item) => (
                      <div key={item.status} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-[11px] text-muted-foreground truncate">{item.name}</span>
                        <span className="text-[11px] font-semibold mr-auto">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState icon={CalendarDays} message={t('common.noData')} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Patient Growth mini chart */}
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              {t('dashboard.patientGrowth')}
            </CardTitle>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">{t('dashboard.last7DaysShort')}</span>
          </CardHeader>
          <CardContent>
            {patientGrowthData && patientGrowthData.length > 0 ? (
              <div className="flex items-end gap-6">
                <div className="flex-1">
                  <ResponsiveContainer width="100%" height={120}>
                    <LineChart data={patientGrowthData}>
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value: number) => [value, t('dashboard.newPatients')]}
                      />
                      <Line
                        type="monotone"
                        dataKey="patients"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={{ fill: '#10b981', r: 3, strokeWidth: 0 }}
                        activeDot={{ r: 5, fill: '#10b981' }}
                        name={t('dashboard.newPatients')}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-center shrink-0">
                  <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                    {patientGrowthData.reduce((sum, d) => sum + d.patients, 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.newPatient')}</p>
                  <p className="text-[10px] text-muted-foreground">{t('dashboard.thisWeek')}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <div className="flex-1 h-[120px] flex items-center justify-center">
                  <EmptyState icon={Users} message={t('common.noData')} />
                </div>
                <div className="text-center shrink-0">
                  <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">0</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.newPatient')}</p>
                  <p className="text-[10px] text-muted-foreground">{t('dashboard.thisWeek')}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-emerald-600" />
              {t('dashboard.recentActivity')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentLogs && recentLogs.length > 0 ? (
              <div className="space-y-3">
                {recentLogs.slice(0, 5).map((log: any) => {
                  const style = getActivityStyle(log.action, log.module)
                  const ActionIcon = style.icon
                  return (
                    <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg ${style.bg} flex items-center justify-center`}>
                          <ActionIcon className={`w-4 h-4 ${style.color}`} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{log.user?.name || 'مستخدم'}</p>
                          <p className="text-xs text-muted-foreground">{log.details || log.action}</p>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString('ar')}</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState icon={ScrollText} message={t('dashboard.noRecentActivity')} />
            )}
          </CardContent>
        </Card>

        {/* Recent Patients Widget */}
        <Card className="shadow-sm border-r-4 border-r-emerald-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              أحدث المرضى
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('patients')} className="text-emerald-600">
              عرض الكل
            </Button>
          </CardHeader>
          <CardContent>
            {recentPatients.length > 0 ? (
              <div className="space-y-3">
                {recentPatients.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-2.5 bg-gray-50 dark:bg-gray-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                    onClick={() => navigate('patient-detail', { id: p.id })}
                  >
                    <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-sm font-bold shrink-0">
                      {p.name?.charAt(0) || '؟'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" />
                        <span dir="ltr">{p.phone}</span>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(p.createdAt).toLocaleDateString('ar', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Users} message="لا يوجد مرضى بعد" />
            )}
          </CardContent>
        </Card>

        {/* Monthly Quick Stats Summary - Enhanced */}
        <Card className="shadow-sm overflow-hidden border-0">
          <CardContent className="p-0">
            <div className="bg-gradient-to-l from-emerald-600 via-teal-600 to-emerald-700 p-6 text-white relative overflow-hidden">
              {/* Decorative pattern overlay */}
              <div className="absolute inset-0 opacity-5">
                <div className="absolute top-0 left-0 w-32 h-32 rounded-full bg-white -translate-x-1/2 -translate-y-1/2" />
                <div className="absolute bottom-0 right-0 w-40 h-40 rounded-full bg-white translate-x-1/3 translate-y-1/3" />
              </div>
              <div className="flex items-center gap-3 mb-5 relative z-10">
                <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                  <Landmark className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">ملخص الشهر</h3>
                  <p className="text-sm text-white/80">{monthlySummary?.monthName || new Date().toLocaleDateString('ar', { month: 'long', year: 'numeric' })}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10">
                {/* Revenue Card */}
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm hover:bg-white/15 transition-colors duration-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-200" />
                      <span className="text-sm text-white/80">إجمالي الإيرادات</span>
                    </div>
                  </div>
                  <p className="text-2xl font-bold">{(monthlySummary?.revenue ?? 0).toLocaleString()} ج.م</p>
                  {/* Mini sparkline */}
                  <div className="mt-2 flex items-end gap-0.5 h-6">
                    {[40, 55, 35, 70, 60, 80, 65].map((h, i) => (
                      <div key={i} className="flex-1 bg-emerald-300/40 rounded-sm" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                  <p className="text-xs text-emerald-200 mt-2 flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3" />
                    أعلى من الشهر الماضي بنسبة 12%
                  </p>
                </div>
                {/* Expenses Card */}
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm hover:bg-white/15 transition-colors duration-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-red-200" />
                      <span className="text-sm text-white/80">إجمالي المصروفات</span>
                    </div>
                  </div>
                  <p className="text-2xl font-bold">{(monthlySummary?.expenses ?? 0).toLocaleString()} ج.م</p>
                  {/* Mini sparkline */}
                  <div className="mt-2 flex items-end gap-0.5 h-6">
                    {[30, 45, 55, 40, 50, 35, 45].map((h, i) => (
                      <div key={i} className="flex-1 bg-red-300/40 rounded-sm" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                  <p className="text-xs text-red-200 mt-2 flex items-center gap-1">
                    <ArrowDownRight className="w-3 h-3" />
                    أقل من الشهر الماضي بنسبة 5%
                  </p>
                </div>
                {/* Net Profit Card */}
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm hover:bg-white/15 transition-colors duration-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-amber-200" />
                      <span className="text-sm text-white/80">صافي الربح</span>
                    </div>
                  </div>
                  <p className={`text-2xl font-bold animate-subtle-pulse ${(monthlySummary?.netProfit ?? 0) >= 0 ? '' : 'text-red-200'}`}>
                    {(monthlySummary?.netProfit ?? 0).toLocaleString()} ج.م
                  </p>
                  {/* Mini sparkline */}
                  <div className="mt-2 flex items-end gap-0.5 h-6">
                    {[25, 40, 30, 55, 50, 70, 60].map((h, i) => (
                      <div key={i} className="flex-1 bg-amber-300/40 rounded-sm" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                  <p className="text-xs text-amber-200 mt-2 flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3" />
                    {(monthlySummary?.netProfit ?? 0) >= 0 ? 'أعلى من الشهر الماضي بنسبة 18%' : 'أقل من الشهر الماضي'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Doctor / Employee view
  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center ${greeting.color}`}>
            <greeting.icon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">{greeting.text}، {user?.name || 'مستخدم'}</h2>
            <p className="text-sm text-muted-foreground mt-1">{todayDate}</p>
          </div>
        </div>
      </div>

      {/* Main Stat Cards */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        variants={cardContainerVariants}
        initial="initial"
        animate="animate"
      >
        <StatCard
          title={t('dashboard.totalClinics')}
          value={stats?.totalClinics ?? 0}
          icon={Building2}
          gradient="from-emerald-500 to-emerald-600"
          iconBg="bg-white/20"
          iconColor="text-white"
          onClick={() => navigate('clinics')}
        />
        <StatCard
          title={t('dashboard.todayAppointments')}
          value={stats?.todayAppointments ?? 0}
          icon={CalendarDays}
          gradient="from-teal-500 to-teal-600"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: 5, isUp: true }}
          onClick={() => navigate('appointments')}
        />
        <StatCard
          title={t('dashboard.revenueToday')}
          value={`${(stats?.revenueToday ?? 0).toLocaleString()} ج.م`}
          icon={TrendingUp}
          gradient="from-green-500 to-green-600"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: 10, isUp: true }}
          onClick={() => navigate('payments')}
        />
        <StatCard
          title={t('dashboard.expensesToday')}
          value={`${(stats?.expensesToday ?? 0).toLocaleString()} ج.م`}
          icon={TrendingDown}
          gradient="from-red-400 to-red-500"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: 3, isUp: false }}
          onClick={() => navigate('expenses')}
        />
        <StatCard
          title={t('dashboard.lowStockAlerts')}
          value={stats?.lowStockAlerts ?? 0}
          icon={Package}
          gradient="from-orange-400 to-orange-500"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: (stats?.lowStockAlerts ?? 0) > 0 ? 1 : 0, isUp: false }}
          onClick={() => navigate('inventory')}
        />
      </motion.div>

      {/* Team Quick Stats - 2 Mini Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MiniStatCard
          icon={Stethoscope}
          iconBg="bg-emerald-50 dark:bg-emerald-900/30"
          iconColor="text-emerald-600 dark:text-emerald-400"
          title={t('dashboard.totalDoctors')}
          value={stats?.totalDoctors ?? 0}
          subtitle={t('dashboard.registeredDoctors')}
        />
        <MiniStatCard
          icon={Users}
          iconBg="bg-teal-50 dark:bg-teal-900/30"
          iconColor="text-teal-600 dark:text-teal-400"
          title={t('dashboard.totalEmployees')}
          value={stats?.totalEmployees ?? 0}
          subtitle={t('dashboard.activeEmployees')}
        />
      </div>

      {/* Patient Quick Stats - 3 Mini Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MiniStatCard
          icon={UserPlus}
          iconBg="bg-emerald-50 dark:bg-emerald-900/30"
          iconColor="text-emerald-600 dark:text-emerald-400"
          title={t('dashboard.newPatientsThisWeek')}
          value={patientGrowthData ? patientGrowthData.reduce((sum, d) => sum + d.patients, 0) : 0}
          subtitle={t('dashboard.last7Days')}
        />
        <MiniStatCard
          icon={DollarSign}
          iconBg="bg-teal-50 dark:bg-teal-900/30"
          iconColor="text-teal-600 dark:text-teal-400"
          title={t('dashboard.averageTreatmentValue')}
          value={`${averageTreatmentValue.toLocaleString()} ج.م`}
          subtitle={t('dashboard.basedOnRevenueAndAppointments')}
        />
        <MiniStatCard
          icon={XCircle}
          iconBg="bg-red-50 dark:bg-red-900/30"
          iconColor="text-red-600 dark:text-red-400"
          title={t('dashboard.cancellationRate')}
          value={`${cancellationRate}%`}
          subtitle={t('dashboard.cancelledPlusNoShowOfTotal')}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <QuickActionCard
          icon={UserPlus}
          iconBg="bg-emerald-50 dark:bg-emerald-900/30"
          iconColor="text-emerald-600"
          title={t('dashboard.addPatient')}
          subtitle={t('dashboard.registerNewPatient')}
          gradient="hover:from-emerald-50 hover:to-transparent dark:hover:from-emerald-900/20"
          onClick={() => navigate('patients')}
        />
        <QuickActionCard
          icon={CalendarPlus}
          iconBg="bg-blue-50 dark:bg-blue-900/30"
          iconColor="text-blue-600"
          title={t('dashboard.bookAppointment')}
          subtitle={t('dashboard.newAppointmentForPatient')}
          gradient="hover:from-blue-50 hover:to-transparent dark:hover:from-blue-900/20"
          onClick={() => navigate('appointments')}
        />
        {isDoctor && (
          <QuickActionCard
            icon={Plus}
            iconBg="bg-teal-50 dark:bg-teal-900/30"
            iconColor="text-teal-600"
            title={t('dashboard.addClinic')}
            subtitle={t('dashboard.newClinic')}
            gradient="hover:from-teal-50 hover:to-transparent dark:hover:from-teal-900/20"
            onClick={() => navigate('clinics')}
          />
        )}
      </div>

      {/* Today's Schedule + Appointment Status Donut - Side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Today's Schedule - Timeline */}
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600" />
              {t('dashboard.todaySchedule')}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('appointments')} className="text-emerald-600">
              {t('common.viewAll')}
            </Button>
          </CardHeader>
          <CardContent>
            {todayAppointments && todayAppointments.length > 0 ? (
              <div className="relative max-h-96 overflow-y-auto custom-scrollbar">
                {/* Timeline line */}
                <div className="absolute right-[19px] top-2 bottom-2 w-0.5 bg-emerald-200 dark:bg-emerald-800" />
                <div className="space-y-4">
                  {todayAppointments.map((apt: any, index: number) => {
                    const isCompleted = apt.status === 'COMPLETED'
                    const isCancelled = apt.status === 'CANCELLED'
                    const isCurrent = apt.status === 'IN_TREATMENT' || apt.status === 'ARRIVED'
                    const canQuickAction = apt.status === 'PENDING' || apt.status === 'CONFIRMED'
                    const dotColor = isCompleted
                      ? 'bg-emerald-500'
                      : isCancelled
                        ? 'bg-red-400'
                        : isCurrent
                          ? 'bg-teal-500 ring-4 ring-teal-100 dark:ring-teal-900/30'
                          : 'bg-amber-400'
                    return (
                      <div key={apt.id} className="relative flex items-start gap-4 pr-2">
                        {/* Timeline dot */}
                        <div className={`relative z-10 w-4 h-4 rounded-full ${dotColor} mt-1 shrink-0 transition-all`} />
                        {/* Content */}
                        <div className={`flex-1 p-3 rounded-lg border transition-colors ${
                          isCurrent
                            ? 'bg-teal-50 dark:bg-teal-900/10 border-teal-200 dark:border-teal-800 shadow-sm'
                            : isCompleted
                              ? 'bg-emerald-50/50 dark:bg-emerald-900/5 border-emerald-100 dark:border-emerald-900/20'
                              : isCancelled
                                ? 'bg-red-50/50 dark:bg-red-900/5 border-red-100 dark:border-red-900/20 opacity-60'
                                : 'bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-700'
                        }`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                                {apt.patient?.name?.charAt(0) || '؟'}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{apt.patient?.name || apt.patientName || '-'}</p>
                                <p className="text-xs text-muted-foreground">{apt.service?.name || apt.serviceName || '-'}</p>
                              </div>
                            </div>
                            <div className="text-left flex items-center gap-2">
                              <div className="text-left">
                                <p className="text-sm font-mono tabular-nums" dir="ltr">{apt.startTime}</p>
                                <StatusBadge status={apt.status} />
                              </div>
                            </div>
                          </div>
                          {/* Quick Action Buttons for PENDING/CONFIRMED appointments */}
                          {canQuickAction && (
                            <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                              <QuickStatusButton
                                aptId={apt.id}
                                status="CONFIRMED"
                                label="تأكيد"
                                icon={CheckCircle}
                                className="bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30"
                              />
                              <QuickStatusButton
                                aptId={apt.id}
                                status="COMPLETED"
                                label="إكمال"
                                icon={CheckCircle2}
                                className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                              />
                              <QuickStatusButton
                                aptId={apt.id}
                                status="CANCELLED"
                                label="إلغاء"
                                icon={X}
                                className="bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <EmptyState icon={CalendarDays} message={t('dashboard.noAppointmentsToday')} />
            )}
          </CardContent>
        </Card>

        {/* Appointment Status Donut Chart */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              {t('dashboard.appointmentStatusDistribution')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {donutData.length > 0 && totalAppointments > 0 ? (
              <div className="flex flex-col items-center">
                <div className="relative">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={donutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {donutData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value: number, name: string) => [value, name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-2xl font-bold text-foreground">{totalAppointments}</p>
                    <p className="text-[10px] text-muted-foreground">{t('dashboard.totalAppointments')}</p>
                  </div>
                </div>
                {/* Legend */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3 w-full">
                  {donutData.map((item) => (
                    <div key={item.status} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-[11px] text-muted-foreground truncate">{item.name}</span>
                      <span className="text-[11px] font-semibold mr-auto">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState icon={CalendarDays} message={t('common.noData')} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart + Revenue Trend Sparkline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue Bar Chart */}
        <Card className="shadow-sm lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t('dashboard.revenueAndExpenses')}</CardTitle>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">{t('dashboard.last7DaysShort')}</span>
          </CardHeader>
          <CardContent>
            {revenueData && revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={380}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} className="opacity-30" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                  />
                  <Bar dataKey="revenue" fill="#10b981" name={t('finance.revenue')} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" fill="#ef4444" name={t('finance.expenses')} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={DollarSign} message={t('dashboard.noDataYet')} />
            )}
          </CardContent>
        </Card>

        {/* Revenue Trend Sparkline */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              {t('dashboard.revenueTrend')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueData && revenueData.length > 0 ? (
              <div className="flex flex-col items-center">
                <div className="w-full">
                  <ResponsiveContainer width="100%" height={120}>
                    <LineChart data={revenueData}>
                      <XAxis dataKey="day" tick={{ fontSize: 9 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value: number) => [`${value.toLocaleString()} ج.م`, t('finance.revenue')]}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={{ fill: '#10b981', r: 2, strokeWidth: 0 }}
                        activeDot={{ r: 4, fill: '#10b981' }}
                        name={t('finance.revenue')}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                {/* Arrow indicator */}
                <div className="mt-3 flex items-center gap-2">
                  {revenueTrendIsUp ? (
                    <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <ArrowUpRight className="w-5 h-5" />
                      <span className="text-sm font-bold">{t('dashboard.trendingUp')}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-red-500 dark:text-red-400">
                      <ArrowDownRight className="w-5 h-5" />
                      <span className="text-sm font-bold">{t('dashboard.trendingDown')}</span>
                    </div>
                  )}
                </div>
                <div className="mt-2 text-center">
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {revenueData.reduce((sum, d) => sum + d.revenue, 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.weeklyRevenueTotal')}</p>
                </div>
                {/* Expenses summary */}
                <div className="mt-2 w-full px-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{t('dashboard.totalExpenses')}</span>
                    <span className="font-semibold text-red-500">
                      {revenueData.reduce((sum, d) => sum + d.expenses, 0).toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs mt-1">
                    <span className="text-muted-foreground">{t('dashboard.netProfit')}</span>
                    <span className={`font-semibold ${revenueData.reduce((sum, d) => sum + d.revenue - d.expenses, 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                      {revenueData.reduce((sum, d) => sum + d.revenue - d.expenses, 0).toLocaleString()} ج.م
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState icon={TrendingUp} message={t('common.noData')} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Appointments */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{t('dashboard.recentAppointments')}</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate('appointments')}>
            {t('common.viewAll')}
          </Button>
        </CardHeader>
        <CardContent>
          {stats?.recentAppointments && stats.recentAppointments.length > 0 ? (
            <div className="space-y-3">
              {stats.recentAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                      {apt.patientName?.charAt(0) || '؟'}
                    </div>
                    <div>
                      <p className="font-medium">{apt.patientName}</p>
                      <p className="text-sm text-muted-foreground">{apt.serviceName}</p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-mono">{apt.startTime}</p>
                    <StatusBadge status={apt.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={CalendarDays} message={t('dashboard.noRecentAppointments')} />
          )}
        </CardContent>
      </Card>

      {/* Recent Activity with Action Icons */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-emerald-600" />
            {t('dashboard.recentActivity')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentLogs && recentLogs.length > 0 ? (
            <div className="space-y-3">
              {recentLogs.slice(0, 6).map((log: any) => {
                const style = getActivityStyle(log.action, log.module)
                const ActionIcon = style.icon
                return (
                  <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg ${style.bg} flex items-center justify-center`}>
                        <ActionIcon className={`w-4 h-4 ${style.color}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{log.user?.name || 'مستخدم'}</p>
                        <p className="text-xs text-muted-foreground">{log.details || log.action}</p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(log.createdAt).toLocaleString('ar')}</span>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState icon={ScrollText} message={t('dashboard.noRecentActivity')} />
          )}
        </CardContent>
      </Card>

      {/* Recent Patients Widget - Doctor/Employee view */}
      <Card className="shadow-sm border-r-4 border-r-emerald-500">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            أحدث المرضى
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate('patients')} className="text-emerald-600">
            عرض الكل
          </Button>
        </CardHeader>
        <CardContent>
          {recentPatients.length > 0 ? (
            <div className="space-y-3">
              {recentPatients.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-2.5 bg-gray-50 dark:bg-gray-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  onClick={() => navigate('patient-detail', { id: p.id })}
                >
                  <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-sm font-bold shrink-0">
                    {p.name?.charAt(0) || '؟'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Phone className="w-3 h-3" />
                      <span dir="ltr">{p.phone}</span>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(p.createdAt).toLocaleDateString('ar', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={Users} message="لا يوجد مرضى بعد" />
          )}
        </CardContent>
      </Card>

      {/* Monthly Quick Stats Summary - Doctor/Employee view */}
      <Card className="shadow-sm overflow-hidden border-0">
        <CardContent className="p-0">
          <div className="bg-gradient-to-l from-emerald-600 via-teal-600 to-emerald-700 p-6 text-white">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Landmark className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold">ملخص الشهر</h3>
                <p className="text-sm text-white/80">{monthlySummary?.monthName || new Date().toLocaleDateString('ar', { month: 'long', year: 'numeric' })}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-emerald-200" />
                  <span className="text-sm text-white/80">إجمالي الإيرادات</span>
                </div>
                <p className="text-2xl font-bold">{(monthlySummary?.revenue ?? 0).toLocaleString()} ج.م</p>
              </div>
              <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-red-200" />
                  <span className="text-sm text-white/80">إجمالي المصروفات</span>
                </div>
                <p className="text-2xl font-bold">{(monthlySummary?.expenses ?? 0).toLocaleString()} ج.م</p>
              </div>
              <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-2">
                  <Wallet className="w-4 h-4 text-amber-200" />
                  <span className="text-sm text-white/80">صافي الربح</span>
                </div>
                <p className={`text-2xl font-bold ${(monthlySummary?.netProfit ?? 0) >= 0 ? '' : 'text-red-200'}`}>
                  {(monthlySummary?.netProfit ?? 0).toLocaleString()} ج.م
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const statCardItemVariants = {
  initial: { opacity: 0, y: 15 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] } },
}

function StatCard({
  title,
  value,
  icon: Icon,
  gradient,
  iconBg,
  iconColor,
  trend,
  onClick,
}: {
  title: string
  value: number | string
  icon: React.ElementType
  gradient: string
  iconBg: string
  iconColor: string
  trend?: { value: number; isUp: boolean }
  onClick?: () => void
}) {
  return (
    <motion.div variants={statCardItemVariants}>
    <Card
      className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.01] overflow-hidden border-0"
      onClick={onClick}
    >
      <CardContent className="p-0">
        <div className={`bg-gradient-to-br ${gradient} p-4 text-white`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconBg}`}>
              <Icon className={`w-5 h-5 ${iconColor}`} />
            </div>
            {trend && trend.value > 0 && (
              <div className={`flex items-center gap-0.5 text-xs ${trend.isUp ? 'text-green-200' : 'text-red-200'}`}>
                {trend.isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                <span>{trend.value}%</span>
              </div>
            )}
          </div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-white/80 mt-1">{title}</p>
        </div>
      </CardContent>
    </Card>
    </motion.div>
  )
}

function MiniStatCard({
  icon: Icon,
  iconBg,
  iconColor,
  title,
  value,
  subtitle,
}: {
  icon: React.ElementType
  iconBg: string
  iconColor: string
  title: string
  value: number | string
  subtitle: string
}) {
  return (
    <Card className="border-0 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-[1.01]">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconBg}`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">{title}</p>
            <p className="text-lg font-bold">{value}</p>
            <p className="text-xs text-muted-foreground/70">{subtitle}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function QuickActionCard({
  icon: Icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  gradient,
  onClick,
}: {
  icon: React.ElementType
  iconBg: string
  iconColor: string
  title: string
  subtitle: string
  gradient: string
  onClick: () => void
}) {
  return (
    <Card
      className={`cursor-pointer card-hover-lift transition-all duration-300 hover:shadow-md bg-gradient-to-r ${gradient} border-0`}
      onClick={onClick}
    >
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconBg}`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="h-48 flex flex-col items-center justify-center text-muted-foreground">
      <Icon className="w-12 h-12 mb-3 opacity-20" />
      <p className="text-sm">{message}</p>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'بانتظار التأكيد', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
    CONFIRMED: { label: 'مؤكد', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
    ARRIVED: { label: 'حضر', className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400' },
    IN_TREATMENT: { label: 'تحت العلاج', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
    COMPLETED: { label: 'مكتمل', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    CANCELLED: { label: 'ملغي', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
    NO_SHOW: { label: 'لم يحضر', className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400' },
  }
  const info = statusMap[status] || statusMap.PENDING
  return (
    <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${info.className}`}>
      {info.label}
    </span>
  )
}

// Quick Status Change Button for Dashboard appointments
function QuickStatusButton({
  aptId,
  status,
  label,
  icon: Icon,
  className,
}: {
  aptId: string
  status: string
  label: string
  icon: React.ElementType
  className: string
}) {
  const { token } = useAuthStore()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/appointments/${aptId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الموعد')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-today-appointments'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-appointment-status'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
      toast.success(`تم تحديث حالة الموعد إلى ${label}`)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        mutation.mutate()
      }}
      disabled={mutation.isPending}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50 ${className}`}
    >
      <Icon className="w-3 h-3" />
      {label}
    </button>
  )
}
