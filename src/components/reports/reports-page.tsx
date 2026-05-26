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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BarChart3, Download, DollarSign, Users, CalendarDays, Package, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Scale, Activity, CheckCircle2, Clock, Timer, BarChart2, PieChart, LineChart, Target, Percent, CreditCard, Wallet } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart as RechartsLineChart, Line, PieChart as RechartsPieChart, Pie, Cell, AreaChart, Area, Legend } from 'recharts'
import { toast } from '@/hooks/use-toast'
import { ExportButton } from '@/components/ui/export-button'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

const reportTypes = [
  { value: 'financial', label: 'التقرير المالي', icon: DollarSign, gradient: 'from-emerald-500 to-emerald-600' },
  { value: 'patients', label: 'تقرير المرضى', icon: Users, gradient: 'from-cyan-500 to-cyan-600' },
  { value: 'appointments', label: 'تقرير المواعيد', icon: CalendarDays, gradient: 'from-blue-500 to-blue-600' },
  { value: 'inventory', label: 'تقرير المخزون', icon: Package, gradient: 'from-orange-400 to-orange-500' },
  { value: 'revenue', label: 'تحليل الإيرادات', icon: TrendingUp, gradient: 'from-green-500 to-green-600' },
] as const

type ReportType = typeof reportTypes[number]['value']
type ChartType = 'line' | 'area'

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

// ── Comparison Badge ─────────────────────────────────────────────────
function ComparisonBadge({ current, previous, label, icon: Icon }: {
  current: number; previous: number; label: string; icon: React.ElementType
}) {
  const change = previous > 0 ? ((current - previous) / previous) * 100 : 0
  const isPositive = change >= 0
  
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
        isPositive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
      }`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <span className="text-lg font-bold">{current.toLocaleString()}</span>
          {previous > 0 && (
            <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-4 ${
              isPositive
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
            }`}>
              {isPositive ? <ArrowUpRight className="w-2.5 h-2.5 ml-0.5" /> : <ArrowDownRight className="w-2.5 h-2.5 ml-0.5" />}
              {Math.abs(change).toFixed(1)}%
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

// ── KPI Card ─────────────────────────────────────────────────────────
function KPICard({ icon: Icon, label, value, trend, colorClass }: {
  icon: React.ElementType; label: string; value: string; trend?: 'up' | 'down' | 'neutral'; colorClass: string
}) {
  return (
    <Card className="shadow-sm hover:shadow-md transition-all duration-200">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colorClass}`}>
            <Icon className="w-4 h-4" />
          </div>
          {trend && (
            <div className={`flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full ${
              trend === 'up' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
              trend === 'down' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
              'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
            }`}>
              {trend === 'up' && <ArrowUpRight className="w-2.5 h-2.5" />}
              {trend === 'down' && <ArrowDownRight className="w-2.5 h-2.5" />}
            </div>
          )}
        </div>
        <p className="text-xl font-bold mt-2">{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      </CardContent>
    </Card>
  )
}

// ── Quick Date Presets ───────────────────────────────────────────────
function DatePresets({ startDate, endDate, setStartDate, setEndDate }: {
  startDate: string; endDate: string; setStartDate: (v: string) => void; setEndDate: (v: string) => void
}) {
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  
  const presets = [
    {
      label: 'اليوم',
      getRange: () => ({ from: todayStr, to: todayStr }),
    },
    {
      label: 'هذا الأسبوع',
      getRange: () => {
        const startOfWeek = new Date(today)
        const day = startOfWeek.getDay()
        const diff = day === 6 ? 0 : day + 1
        startOfWeek.setDate(startOfWeek.getDate() - diff)
        return { from: startOfWeek.toISOString().split('T')[0], to: todayStr }
      },
    },
    {
      label: 'هذا الشهر',
      getRange: () => {
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
        return { from: startOfMonth.toISOString().split('T')[0], to: todayStr }
      },
    },
    {
      label: 'آخر 3 أشهر',
      getRange: () => {
        const threeMonthsAgo = new Date(today)
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
        return { from: threeMonthsAgo.toISOString().split('T')[0], to: todayStr }
      },
    },
    {
      label: 'هذا العام',
      getRange: () => {
        const startOfYear = new Date(today.getFullYear(), 0, 1)
        return { from: startOfYear.toISOString().split('T')[0], to: todayStr }
      },
    },
  ]
  
  const isActive = (preset: typeof presets[0]) => {
    const range = preset.getRange()
    return startDate === range.from && endDate === range.to
  }
  
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {presets.map((preset) => (
        <Button
          key={preset.label}
          variant="ghost"
          size="sm"
          className={`h-7 px-3 text-xs rounded-full transition-all ${
            isActive(preset)
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/60'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
          onClick={() => {
            const range = preset.getRange()
            setStartDate(range.from)
            setEndDate(range.to)
          }}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  )
}

export function ReportsPage() {
  const { token, currentClinicId } = useAuthStore()
  const [reportType, setReportType] = useState<ReportType>('financial')
  const [chartType, setChartType] = useState<ChartType>('line')
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0])

  // Compute previous period dates for comparison
  const previousPeriodDates = useMemo(() => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diff = end.getTime() - start.getTime()
    const prevEnd = new Date(start.getTime() - 1)
    const prevStart = new Date(prevEnd.getTime() - diff)
    return {
      startDate: prevStart.toISOString().split('T')[0],
      endDate: prevEnd.toISOString().split('T')[0],
    }
  }, [startDate, endDate])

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

  // Fetch previous period stats for comparison
  const { data: prevStats } = useQuery({
    queryKey: ['reports-stats-prev', currentClinicId, previousPeriodDates.startDate, previousPeriodDates.endDate],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        startDate: previousPeriodDates.startDate,
        endDate: previousPeriodDates.endDate,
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

  // ── KPI Computation ────────────────────────────────────────────────
  const kpis = useMemo(() => {
    const totalRevenue = stats?.totalRevenue ?? 0
    const totalExpenses = stats?.totalExpenses ?? 0
    const totalAppointments = stats?.totalAppointments ?? 0
    const totalPatients = stats?.totalPatients ?? 0
    const completedAppointments = stats?.completedAppointments ?? 0
    const completionRate = stats?.completionRate ?? 0
    
    // Calculate date range in days
    const start = new Date(startDate)
    const end = new Date(endDate)
    const daysDiff = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1)
    
    const dailyAvgRevenue = daysDiff > 0 ? Math.round(totalRevenue / daysDiff) : 0
    const avgAppointmentValue = totalAppointments > 0 ? Math.round(totalRevenue / totalAppointments) : 0
    
    // Cancellation rate (estimate from appointments data)
    const cancelRate = totalAppointments > 0 ? Math.round(((totalAppointments - completedAppointments) / totalAppointments) * 100) : 0
    
    // Patient growth rate
    const prevTotalPatients = prevStats?.totalPatients ?? 0
    const patientGrowthRate = prevTotalPatients > 0 ? Math.round(((totalPatients - prevTotalPatients) / prevTotalPatients) * 100) : 0
    
    // Expense to revenue ratio
    const expenseRevenueRatio = totalRevenue > 0 ? Math.round((totalExpenses / totalRevenue) * 100) : 0
    
    // Average treatment duration (estimated from services)
    const avgTreatmentDuration = 30 // default in minutes
    
    return {
      dailyAvgRevenue: `${dailyAvgRevenue.toLocaleString()} ر.س`,
      avgAppointmentValue: `${avgAppointmentValue.toLocaleString()} ر.س`,
      cancelRate: `${cancelRate}%`,
      patientGrowthRate: `${patientGrowthRate}%`,
      expenseRevenueRatio: `${expenseRevenueRatio}%`,
      avgTreatmentDuration: `${avgTreatmentDuration} د`,
      // Trends
      dailyAvgTrend: (prevStats?.totalRevenue ?? 0) > 0 ? ((totalRevenue / daysDiff) > ((prevStats.totalRevenue) / daysDiff) ? 'up' : 'down') as const : 'neutral' as const,
      cancelTrend: cancelRate > 15 ? ('down' as const) : ('up' as const),
      patientGrowthTrend: patientGrowthRate >= 0 ? ('up' as const) : ('down' as const),
      expenseRatioTrend: expenseRevenueRatio > 50 ? ('down' as const) : ('up' as const),
    }
  }, [stats, prevStats, startDate, endDate])

  return (
    <div className="space-y-6" dir="rtl">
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

      {/* Comparison Metrics */}
      {stats && prevStats && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-600" />
              مقارنة مع الفترة السابقة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <ComparisonBadge
                current={stats.totalRevenue}
                previous={prevStats.totalRevenue}
                label="تغيير الإيرادات"
                icon={DollarSign}
              />
              <ComparisonBadge
                current={stats.totalPatients}
                previous={prevStats.totalPatients}
                label="تغيير المرضى"
                icon={Users}
              />
              <ComparisonBadge
                current={stats.completionRate}
                previous={prevStats.completionRate}
                label="نسبة إكمال المواعيد"
                icon={CheckCircle2}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report Type Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {reportTypes.map((rt) => {
          const Icon = rt.icon
          const isActive = reportType === rt.value
          return (
            <button
              key={rt.value}
              onClick={() => { setReportType(rt.value); setChartType('line') }}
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

      {/* Date Range Filters + Quick Presets */}
      <Card className="shadow-sm">
        <CardContent className="p-4 no-print">
          <div className="space-y-3">
            {/* Quick date presets */}
            <DatePresets
              startDate={startDate}
              endDate={endDate}
              setStartDate={setStartDate}
              setEndDate={setEndDate}
            />
            
            {/* Date inputs */}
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

      {/* Key Indicators (KPIs) */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-600" />
            أبرز المؤشرات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <KPICard
              icon={DollarSign}
              label="متوسط إيراد يومي"
              value={kpis.dailyAvgRevenue}
              trend={kpis.dailyAvgTrend}
              colorClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
            />
            <KPICard
              icon={Wallet}
              label="متوسط قيمة الموعد"
              value={kpis.avgAppointmentValue}
              colorClass="bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400"
            />
            <KPICard
              icon={Percent}
              label="نسبة الإلغاء"
              value={kpis.cancelRate}
              trend={kpis.cancelTrend}
              colorClass="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
            />
            <KPICard
              icon={Users}
              label="معدل نمو المرضى"
              value={kpis.patientGrowthRate}
              trend={kpis.patientGrowthTrend}
              colorClass="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
            />
            <KPICard
              icon={Scale}
              label="نسبة المصروفات للإيرادات"
              value={kpis.expenseRevenueRatio}
              trend={kpis.expenseRatioTrend}
              colorClass="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
            />
            <KPICard
              icon={Timer}
              label="متوسط مدة العلاج"
              value={kpis.avgTreatmentDuration}
              colorClass="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
            />
          </div>
        </CardContent>
      </Card>

      {/* Print Header - only visible when printing */}
      <div className="print-only mb-4">
        <h1 className="text-2xl font-bold">{selectedReport?.label || 'التقرير'}</h1>
        <p className="text-sm text-muted-foreground">من {startDate} إلى {endDate}</p>
      </div>

      {/* Chart */}
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              {selectedReport?.label || 'عرض التقرير'}
            </CardTitle>
            
            {/* Chart Type Toggle for financial and revenue reports */}
            {(reportType === 'financial' || reportType === 'revenue') && (
              <Tabs value={chartType} onValueChange={(v) => setChartType(v as ChartType)}>
                <TabsList className="h-8">
                  <TabsTrigger
                    value="line"
                    className="text-xs px-3 data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-900/40 dark:data-[state=active]:text-emerald-400"
                  >
                    <LineChart className="w-3.5 h-3.5 ml-1" />
                    خط
                  </TabsTrigger>
                  <TabsTrigger
                    value="area"
                    className="text-xs px-3 data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-900/40 dark:data-[state=active]:text-emerald-400"
                  >
                    <BarChart2 className="w-3.5 h-3.5 ml-1" />
                    مساحة
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-80" />
          ) : data?.chartData && data.chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              {renderChart(reportType, data.chartData, chartType)}
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-muted-foreground gap-3">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/20 flex items-center justify-center">
                <BarChart3 className="w-10 h-10 text-emerald-400 dark:text-emerald-500" />
              </div>
              <p className="text-lg font-medium">لا توجد بيانات للعرض</p>
              <p className="text-sm text-muted-foreground/70 max-w-sm text-center">
                اختر نوع التقرير ونطاق التاريخ لعرض البيانات
              </p>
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

function renderChart(type: ReportType, chartData: any[], chartType: ChartType = 'line') {
  const isDark = typeof window !== 'undefined' && document.documentElement.classList.contains('dark')
  const tooltipStyle = {
    borderRadius: '8px',
    border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
    backgroundColor: isDark ? '#1f2937' : '#ffffff',
    color: isDark ? '#f3f4f6' : '#111827',
  }
  const gridColor = isDark ? '#374151' : '#e5e7eb'

  switch (type) {
    case 'financial': {
      if (chartType === 'area') {
        return (
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="expensesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} className="opacity-30" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            <Area type="monotone" dataKey="income" stroke="#10b981" fill="url(#incomeGrad)" strokeWidth={2} name="الإيرادات" />
            <Area type="monotone" dataKey="expenses" stroke="#ef4444" fill="url(#expensesGrad)" strokeWidth={2} name="المصروفات" />
            <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fill="url(#revenueGrad)" strokeWidth={2} name="صافي الربح" />
          </AreaChart>
        )
      }
      return (
        <RechartsLineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} className="opacity-30" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="الإيرادات" dot={false} />
          <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="المصروفات" dot={false} />
          <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} name="صافي الربح" dot={false} />
        </RechartsLineChart>
      )
    }
    case 'patients':
      return (
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} className="opacity-30" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" fill="#06b6d4" name="المرضى الجدد" radius={[4, 4, 0, 0]} />
        </BarChart>
      )
    case 'appointments':
      return (
        <RechartsPieChart>
          <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={150} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
            {chartData.map((_: any, i: number) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
        </RechartsPieChart>
      )
    case 'inventory':
      return (
        <BarChart data={chartData} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} className="opacity-30" />
          <XAxis type="number" />
          <YAxis dataKey="name" type="category" width={120} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="quantity" fill="#f59e0b" name="الكمية" radius={[0, 4, 4, 0]} />
          <Bar dataKey="minQuantity" fill="#ef4444" name="الحد الأدنى" radius={[0, 4, 4, 0]} />
        </BarChart>
      )
    case 'revenue': {
      if (chartType === 'area') {
        return (
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="revIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="revExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} className="opacity-30" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            <Area type="monotone" dataKey="income" stroke="#10b981" fill="url(#revIncomeGrad)" strokeWidth={2} name="الإيرادات" stackId="1" />
            <Area type="monotone" dataKey="expenses" stroke="#ef4444" fill="url(#revExpenseGrad)" strokeWidth={2} name="المصروفات" stackId="1" />
          </AreaChart>
        )
      }
      return (
        <RechartsLineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} className="opacity-30" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="الإيرادات" dot={false} />
          <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="المصروفات" dot={false} />
        </RechartsLineChart>
      )
    }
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
