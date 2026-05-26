'use client'

import { useState } from 'react'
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
import { BarChart3, Download, DollarSign, Users, CalendarDays, Package, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { toast } from '@/hooks/use-toast'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

const reportTypes = [
  { value: 'financial', label: 'التقرير المالي', icon: DollarSign, gradient: 'from-emerald-500 to-emerald-600' },
  { value: 'patients', label: 'تقرير المرضى', icon: Users, gradient: 'from-cyan-500 to-cyan-600' },
  { value: 'appointments', label: 'تقرير المواعيد', icon: CalendarDays, gradient: 'from-blue-500 to-blue-600' },
  { value: 'inventory', label: 'تقرير المخزون', icon: Package, gradient: 'from-orange-400 to-orange-500' },
] as const

type ReportType = typeof reportTypes[number]['value']

export function ReportsPage() {
  const { token, currentClinicId } = useAuthStore()
  const [reportType, setReportType] = useState<ReportType>('financial')
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0])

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">التقارير</h2>
        <Button variant="outline" className="gap-2 no-print" onClick={handleExportPDF}>
          <Download className="w-4 h-4" />
          تصدير PDF
        </Button>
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
      <Card>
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

      {/* Summary Stat Cards */}
      {data?.summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(data.summary).map(([key, value], i) => (
            <Card key={key} className="shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br ${reportTypes[i % 4]?.gradient || 'from-emerald-500 to-emerald-600'}`}>
                    {reportType === 'financial' ? (
                      <DollarSign className="w-4 h-4 text-white" />
                    ) : reportType === 'patients' ? (
                      <Users className="w-4 h-4 text-white" />
                    ) : reportType === 'appointments' ? (
                      <CalendarDays className="w-4 h-4 text-white" />
                    ) : (
                      <Package className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 text-xs text-emerald-600">
                    {i % 2 === 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    <span>{i % 2 === 0 ? '↑' : '↓'}</span>
                  </div>
                </div>
                <p className="text-2xl font-bold">{String(value)}</p>
                <p className="text-xs text-muted-foreground">{key}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Print Header - only visible when printing */}
      <div className="print-only mb-4">
        <h1 className="text-2xl font-bold">{selectedReport?.label || 'التقرير'}</h1>
        <p className="text-sm text-muted-foreground">من {startDate} إلى {endDate}</p>
      </div>

      {/* Chart */}
      <Card>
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
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              لا توجد بيانات للعرض
            </div>
          )}
        </CardContent>
      </Card>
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
