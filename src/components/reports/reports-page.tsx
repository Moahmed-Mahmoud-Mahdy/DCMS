'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { BarChart3, Download, DollarSign, Users, CalendarDays, Package, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Scale, Activity, CheckCircle2, Clock } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { toast } from '@/hooks/use-toast'
import { ExportButton } from '@/components/ui/export-button'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

const reportTypes = [
  { value: 'financial', label: 'التقرير المالي', icon: DollarSign, gradient: 'from-emerald-500 to-emerald-600' },
  { value: 'patients', label: 'تقرير المرضى', icon: Users, gradient: 'from-cyan-500 to-cyan-600' },
  { value: 'appointments', label: 'تقرير المواعيد', icon: CalendarDays, gradient: 'from-blue-500 to-blue-600' },
  { value: 'inventory', label: 'تقرير المخزون', icon: Package, gradient: 'from-orange-400 to-orange-500' },
] as const

type ReportType = typeof reportTypes[number]['value']

// ── Stat Card ────────────────────────────────────────────────────────
function StatCard({ icon: Icon, title, value, sub, gradient }: {
  icon: React.ElementType; title: string; value: string | number; sub?: string; gradient: string
}) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5">
      <CardContent className="p-0">
        <div className={`bg-gradient-to-br ${gradient} p-4 text-white`}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/20">
              <Icon className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-white/80 mt-1">{title}</p>
          {sub && <p className="text-xs text-white/60 mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Summary Metric Card ──────────────────────────────────────────────
function MetricCard({ icon: Icon, label, value, colorClass }: {
  icon: React.ElementType; label: string; value: string; colorClass: string
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colorClass}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-lg font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

export function ReportsPage() {
  const { token, currentClinicId } = useAuthStore()
  const [reportType, setReportType] = useState<ReportType>('financial')
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0])

  // Fetch top-level stats
  const { data: stats } = useQuery({
    queryKey: ['reports-stats', currentClinicId, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        startDate,
        endDate,
      })
      const res = await fetch(`/api/reports/stats?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      return res.json() as Promise<{
        totalRevenue: number
        totalExpenses: number
        netProfit: number
        totalAppointments: number
        totalPatients: number
        completedAppointments: number
        completionRate: number
      }>
    },
    enabled: !!currentClinicId,
  })

  // Fetch report data
  const { data, isLoading } = useQuery({
    queryKey: ['reports', currentClinicId, reportType, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        type: reportType,
        startDate,
        endDate,
      })
      const res = await fetch(`/api/reports?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      return res.json() as Promise<{ chartData: any[]; summary: any }>
    },
    enabled: !!currentClinicId,
  })

  const handleExportPDF = () => {
    toast({ title: 'جاري تحضير التقرير للطباعة...' })
    setTimeout(() => window.print(), 300)
  }

  const selectedReport = reportTypes.find(r => r.value === reportType)

  // Prepare CSV export data from chart data
  const exportData = useMemo(() => {
    if (!data?.chartData || data.chartData.length === 0) return []
    return data.chartData.map((item: any) => {
      const row: Record<string, any> = {}
      Object.entries(item).forEach(([key, value]) => {
        if (key !== 'id') row[key] = value
      })
      return row
    })
  }, [data])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">التقارير</h2>
          <p className="text-sm text-muted-foreground mt-1">تحليل شامل لأداء العيادة</p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <ExportButton
            data={exportData}
            filename={`${selectedReport?.label || 'تقرير'}_${new Date().toISOString().split('T')[0]}`}
          />
          <Button variant="outline" className="gap-2" onClick={handleExportPDF}>
            <Download className="w-4 h-4" />
            تصدير PDF
          </Button>
        </div>
      </div>

      {/* Top-Level Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={TrendingUp}
          title="إجمالي الإيرادات"
          value={`${(stats?.totalRevenue ?? 0).toLocaleString()} ر.س`}
          gradient="from-emerald-500 to-emerald-600"
        />
        <StatCard
          icon={TrendingDown}
          title="إجمالي المصروفات"
          value={`${(stats?.totalExpenses ?? 0).toLocaleString()} ر.س`}
          gradient="from-red-400 to-red-500"
        />
        <StatCard
          icon={Scale}
          title="صافي الربح"
          value={`${(stats?.netProfit ?? 0).toLocaleString()} ر.س`}
          sub={stats && stats.netProfit >= 0 ? '↑ ربح' : '↓ خسارة'}
          gradient={stats && stats.netProfit >= 0 ? 'from-teal-500 to-teal-600' : 'from-orange-500 to-orange-600'}
        />
        <StatCard
          icon={CalendarDays}
          title="إجمالي المواعيد"
          value={stats?.totalAppointments ?? 0}
          sub={stats ? `نسبة الإكمال: ${stats.completionRate}%` : ''}
          gradient="from-blue-500 to-blue-600"
        />
      </div>

      {/* Report Type Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {reportTypes.map((rt) => {
          const Icon = rt.icon
          const isActive = reportType === rt.value
          return (
            <button
              key={rt.value}
              onClick={() => setReportType(rt.value)}
              className={`text-right p-4 rounded-xl border-2 transition-all duration-200 hover:scale-[1.02] ${
                isActive
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 shadow-sm'
                  : 'border-transparent bg-card hover:border-muted'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${isActive ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-muted'}`}>
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-600' : 'text-muted-foreground'}`} />
              </div>
              <p className={`text-sm font-medium ${isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-foreground'}`}>
                {rt.label}
              </p>
            </button>
          )
        })}
      </div>

      {/* Date Range Filters */}
      <Card className="shadow-sm">
        <CardContent className="p-4 no-print">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label>من تاريخ</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} dir="ltr" className="w-44" />
            </div>
            <div className="space-y-2">
              <Label>إلى تاريخ</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} dir="ltr" className="w-44" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Summary Stats */}
      {data?.summary && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              ملخص التقرير
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(data.summary).map(([key, value], i) => {
                const icons = [DollarSign, Users, CalendarDays, Package, CheckCircle2, Clock]
                const Icon = icons[i % icons.length]
                const colorClasses = [
                  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
                  'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
                  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
                  'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
                  'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                  'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
                ]
                return (
                  <MetricCard
                    key={key}
                    icon={Icon}
                    label={key}
                    value={String(value)}
                    colorClass={colorClasses[i % colorClasses.length]}
                  />
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Print Header - only visible when printing */}
      <div className="print-only mb-4">
        <h1 className="text-2xl font-bold">{selectedReport?.label || 'التقرير'}</h1>
        <p className="text-sm text-muted-foreground">من {startDate} إلى {endDate}</p>
      </div>

      {/* Chart */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            {selectedReport?.label || 'عرض التقرير'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-80" />
          ) : data?.chartData && data.chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              {renderChart(reportType, data.chartData)}
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-muted-foreground gap-3">
              <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center">
                <BarChart3 className="w-8 h-8 text-muted-foreground/40" />
              </div>
              <p className="text-base font-medium">لا توجد بيانات للعرض</p>
              <p className="text-sm text-muted-foreground/70">جرّب تغيير نطاق التاريخ أو نوع التقرير</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Additional: Completion Rate Summary */}
      {stats && stats.totalAppointments > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              مؤشرات الأداء
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Completion Rate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">نسبة إكمال المواعيد</span>
                  <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                    {stats.completionRate}%
                  </Badge>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${stats.completionRate}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{stats.completedAppointments} مكتمل</span>
                  <span>{stats.totalAppointments} إجمالي</span>
                </div>
              </div>

              {/* Revenue vs Expenses */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">الإيرادات / المصروفات</span>
                  <Badge variant="secondary" className={stats.netProfit >= 0 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}>
                    {stats.netProfit >= 0 ? 'ربح' : 'خسارة'}
                  </Badge>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-500 rounded-r-full transition-all duration-500"
                    style={{ width: `${stats.totalRevenue + stats.totalExpenses > 0 ? (stats.totalRevenue / (stats.totalRevenue + stats.totalExpenses)) * 100 : 50}%` }}
                  />
                  <div
                    className="h-full bg-red-400 rounded-l-full transition-all duration-500"
                    style={{ width: `${stats.totalRevenue + stats.totalExpenses > 0 ? (stats.totalExpenses / (stats.totalRevenue + stats.totalExpenses)) * 100 : 50}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="text-emerald-600">{stats.totalRevenue.toLocaleString()} ر.س</span>
                  <span className="text-red-500">{stats.totalExpenses.toLocaleString()} ر.س</span>
                </div>
              </div>

              {/* Patient count */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">عدد المرضى النشطين</span>
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    {stats.totalPatients}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span className="text-lg font-bold">{stats.totalPatients}</span>
                  <span className="text-sm text-muted-foreground">مريض</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function renderChart(type: ReportType, chartData: any[]) {
  switch (type) {
    case 'financial':
      return (
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            }}
          />
          <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="الإيرادات" dot={false} />
          <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="المصروفات" dot={false} />
          <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} name="صافي الربح" dot={false} />
        </LineChart>
      )
    case 'patients':
      return (
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            }}
          />
          <Bar dataKey="value" fill="#06b6d4" name="المرضى الجدد" radius={[4, 4, 0, 0]} />
        </BarChart>
      )
    case 'appointments':
      return (
        <PieChart>
          <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={150} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
            {chartData.map((_: any, i: number) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      )
    case 'inventory':
      return (
        <BarChart data={chartData} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis type="number" />
          <YAxis dataKey="name" type="category" width={120} />
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            }}
          />
          <Bar dataKey="quantity" fill="#f59e0b" name="الكمية" radius={[0, 4, 4, 0]} />
          <Bar dataKey="minQuantity" fill="#ef4444" name="الحد الأدنى" radius={[0, 4, 4, 0]} />
        </BarChart>
      )
    default:
      return (
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="value" fill="#10b981" name="القيمة" />
        </BarChart>
      )
  }
}
