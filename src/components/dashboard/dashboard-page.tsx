'use client'

import { useQuery } from '@tanstack/react-query'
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
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { ScrollText } from 'lucide-react'

export function DashboardPage() {
  const { user, currentClinicId, token } = useAuthStore()
  const navigate = useNavigationStore((s) => s.navigate)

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

  const { data: recentLogs } = useQuery({
    queryKey: ['dashboard-audit-logs', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/audit-logs?limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
  })

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const isDoctor = user?.role === 'DOCTOR'

  const todayDate = new Date().toLocaleDateString('ar', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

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
          <h2 className="text-2xl font-bold">لوحة التحكم</h2>
          <p className="text-sm text-muted-foreground">{todayDate}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إجمالي الأطباء"
            value={stats?.totalDoctors ?? 0}
            icon={Stethoscope}
            gradient="from-emerald-500 to-emerald-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 12, isUp: true }}
            onClick={() => navigate('employees')}
          />
          <StatCard
            title="إجمالي العيادات"
            value={stats?.totalClinics ?? 0}
            icon={Building2}
            gradient="from-teal-500 to-teal-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 8, isUp: true }}
            onClick={() => navigate('clinics')}
          />
          <StatCard
            title="إجمالي المرضى"
            value={stats?.totalPatients ?? 0}
            icon={Users}
            gradient="from-cyan-500 to-cyan-600"
            iconBg="bg-white/20"
            iconColor="text-white"
            trend={{ value: 15, isUp: true }}
            onClick={() => navigate('patients')}
          />
        </div>

        {/* Revenue chart */}
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>نظرة عامة على الإيرادات</CardTitle>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">آخر 7 أيام</span>
          </CardHeader>
          <CardContent>
            {revenueData && revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={380}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    }}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} name="الإيرادات" dot={false} />
                  <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="المصروفات" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={DollarSign} message="لا توجد بيانات حتى الآن" />
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-emerald-600" />
              النشاط الأخير
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentLogs && recentLogs.length > 0 ? (
              <div className="space-y-3">
                {recentLogs.slice(0, 5).map((log: any) => (
                  <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                        {log.user?.name?.charAt(0) || '؟'}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{log.user?.name || 'مستخدم'}</p>
                        <p className="text-xs text-muted-foreground">{log.details || log.action}</p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString('ar')}</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={ScrollText} message="لا يوجد نشاط حديث" />
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // Doctor / Employee view
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold">لوحة التحكم</h2>
          <p className="text-sm text-muted-foreground mt-1">مرحباً، {user?.name || 'مستخدم'}</p>
        </div>
        <p className="text-sm text-muted-foreground">{todayDate}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="إجمالي العيادات"
          value={stats?.totalClinics ?? 0}
          icon={Building2}
          gradient="from-emerald-500 to-emerald-600"
          iconBg="bg-white/20"
          iconColor="text-white"
          onClick={() => navigate('clinics')}
        />
        <StatCard
          title="مواعيد اليوم"
          value={stats?.todayAppointments ?? 0}
          icon={CalendarDays}
          gradient="from-blue-500 to-blue-600"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: 5, isUp: true }}
          onClick={() => navigate('appointments')}
        />
        <StatCard
          title="إيرادات اليوم"
          value={`${(stats?.revenueToday ?? 0).toLocaleString()} ر.س`}
          icon={TrendingUp}
          gradient="from-green-500 to-green-600"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: 10, isUp: true }}
          onClick={() => navigate('payments')}
        />
        <StatCard
          title="مصروفات اليوم"
          value={`${(stats?.expensesToday ?? 0).toLocaleString()} ر.س`}
          icon={TrendingDown}
          gradient="from-red-400 to-red-500"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: 3, isUp: false }}
          onClick={() => navigate('expenses')}
        />
        <StatCard
          title="تنبيهات المخزون"
          value={stats?.lowStockAlerts ?? 0}
          icon={Package}
          gradient="from-orange-400 to-orange-500"
          iconBg="bg-white/20"
          iconColor="text-white"
          trend={{ value: stats?.lowStockAlerts ?? 0 > 0 ? 1 : 0, isUp: false }}
          onClick={() => navigate('inventory')}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <QuickActionCard
          icon={UserPlus}
          iconBg="bg-emerald-50 dark:bg-emerald-900/30"
          iconColor="text-emerald-600"
          title="إضافة مريض"
          subtitle="تسجيل مريض جديد"
          gradient="hover:from-emerald-50 hover:to-transparent dark:hover:from-emerald-900/20"
          onClick={() => navigate('patients')}
        />
        <QuickActionCard
          icon={CalendarPlus}
          iconBg="bg-blue-50 dark:bg-blue-900/30"
          iconColor="text-blue-600"
          title="حجز موعد"
          subtitle="موعد جديد لمريض"
          gradient="hover:from-blue-50 hover:to-transparent dark:hover:from-blue-900/20"
          onClick={() => navigate('appointments')}
        />
        {isDoctor && (
          <QuickActionCard
            icon={Plus}
            iconBg="bg-teal-50 dark:bg-teal-900/30"
            iconColor="text-teal-600"
            title="إضافة عيادة"
            subtitle="عيادة جديدة"
            gradient="hover:from-teal-50 hover:to-transparent dark:hover:from-teal-900/20"
            onClick={() => navigate('clinics')}
          />
        )}
      </div>

      {/* Revenue Chart */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>الإيرادات والمصروفات</CardTitle>
          <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">آخر 7 أيام</span>
        </CardHeader>
        <CardContent>
          {revenueData && revenueData.length > 0 ? (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                  }}
                />
                <Bar dataKey="revenue" fill="#10b981" name="الإيرادات" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="#ef4444" name="المصروفات" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState icon={DollarSign} message="لا توجد بيانات حتى الآن" />
          )}
        </CardContent>
      </Card>

      {/* Recent Appointments */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>المواعيد الأخيرة</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate('appointments')}>
            عرض الكل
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
                  <div>
                    <p className="font-medium">{apt.patientName}</p>
                    <p className="text-sm text-muted-foreground">{apt.serviceName}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-sm">{apt.startTime}</p>
                    <StatusBadge status={apt.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={CalendarDays} message="لا توجد مواعيد حديثة" />
          )}
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-emerald-600" />
            النشاط الأخير
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentLogs && recentLogs.length > 0 ? (
            <div className="space-y-3">
              {recentLogs.slice(0, 5).map((log: any) => (
                <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                      {log.user?.name?.charAt(0) || '؟'}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{log.user?.name || 'مستخدم'}</p>
                      <p className="text-xs text-muted-foreground">{log.details || log.action}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString('ar')}</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={ScrollText} message="لا يوجد نشاط حديث" />
          )}
        </CardContent>
      </Card>
    </div>
  )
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
    <Card
      className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] overflow-hidden border-0"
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
      className={`cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:scale-[1.02] bg-gradient-to-r ${gradient} border-0`}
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
