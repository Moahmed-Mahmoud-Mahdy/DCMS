'use client'

import { useState, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/language-store'
import { useTheme } from 'next-themes'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  CreditCard,
  Receipt,
  Wallet,
  Plus,
  DollarSign,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Building2,
  Lock,
  Printer,
  FileText,
  Phone,
  QrCode,
  Sparkles,
  Clock,
  AlertCircle,
  Banknote,
  CreditCard as CardIcon,
  ArrowRightLeft,
  Download,
  Share2,
  Search,
  Stethoscope,
  User,
  Building2 as Building2Icon,
  Zap,
  Package,
  Wrench,
  Megaphone,
  Shield,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { toast } from '@/hooks/use-toast'
import { ExportButton } from '@/components/ui/export-button'
import { InvoiceTemplate } from '@/components/finance/invoice-template'
import { generateInvoicePDF, downloadInvoiceHTML } from '@/lib/pdf-invoice'

// ==========================================
// Types
// ==========================================

interface FinanceStats {
  monthlyRevenue: Array<{ month: string; revenue: number; expenses: number }>
  methodDistribution: {
    cash: { count: number; total: number }
    card: { count: number; total: number }
    transfer: { count: number; total: number }
  }
  summary: {
    totalPayments: number
    totalPaid: number
    totalRemaining: number
    totalExpenses: number
  }
}

// ==========================================
// Main Finance Page
// ==========================================

export function FinancePage() {
  const { token, currentClinicId } = useAuthStore()
  const { resolvedTheme } = useTheme()
  const chartTooltipStyle = {
    borderRadius: '8px',
    border: `1px solid ${resolvedTheme === 'dark' ? '#374151' : '#e5e7eb'}`,
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
    backgroundColor: resolvedTheme === 'dark' ? '#1f2937' : '#ffffff',
    color: resolvedTheme === 'dark' ? '#f3f4f6' : '#111827',
    direction: 'rtl' as const,
  }
  const chartGridColor = resolvedTheme === 'dark' ? '#374151' : '#e5e7eb'
  const { t } = useLanguageStore()

  const { data: summary } = useQuery({
    queryKey: ['finance-summary', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/dashboard?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      return res.json()
    },
  })

  const { data: revenueData } = useQuery({
    queryKey: ['finance-revenue', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/dashboard/revenue?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<Array<{ day: string; revenue: number; expenses: number }>>
    },
  })

  const { data: financeStats } = useQuery({
    queryKey: ['finance-stats', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/finance/stats?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      return res.json() as Promise<FinanceStats>
    },
    enabled: !!currentClinicId,
  })

  const revenue = summary?.revenueToday || 0
  const expenses = summary?.expensesToday || 0
  const net = revenue - expenses

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">{t('pages.finance')}</h2>
        <div className="flex items-center gap-2 no-print">
          <Button variant="outline" className="gap-2" onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            طباعة
          </Button>
        </div>
      </div>

      {!currentClinicId ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">الرجاء اختيار عيادة من القائمة أعلاه</p>
            <p className="text-sm mt-1">يجب تحديد عيادة لعرض البيانات المالية</p>
          </CardContent>
        </Card>
      ) : (
      <>
      {/* Enhanced Summary Cards with gradients */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="overflow-hidden border-0 shadow-sm hover:scale-[1.02] transition-transform duration-200">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-0.5 text-emerald-200 text-xs">
                  <BarChart3 className="w-3 h-3" />
                  <span>إجمالي</span>
                </div>
              </div>
              <p className="text-3xl font-bold">{(financeStats?.summary.totalPayments || 0).toLocaleString()} ج.م</p>
              <p className="text-sm text-white/80 mt-1">{t('finance.totalRevenue')}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-0 shadow-sm hover:scale-[1.02] transition-transform duration-200">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-0.5 text-green-200 text-xs">
                  <ArrowUpRight className="w-3 h-3" />
                  <span>↑ مدفوع</span>
                </div>
              </div>
              <p className="text-3xl font-bold">{(financeStats?.summary.totalPaid || 0).toLocaleString()} ج.م</p>
              <p className="text-sm text-white/80 mt-1">{t('finance.paid')}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-0 shadow-sm hover:scale-[1.02] transition-transform duration-200">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-orange-400 to-orange-500 p-6 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-0.5 text-orange-200 text-xs">
                  <AlertCircle className="w-3 h-3" />
                  <span>{t('finance.remaining')}</span>
                </div>
              </div>
              <p className="text-3xl font-bold">{(financeStats?.summary.totalRemaining || 0).toLocaleString()} ج.م</p>
              <p className="text-sm text-white/80 mt-1">{t('finance.remaining')}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-0 shadow-sm hover:scale-[1.02] transition-transform duration-200">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-red-400 to-red-500 p-6 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-0.5 text-red-200 text-xs">
                  <ArrowDownRight className="w-3 h-3" />
                  <span>↓ مصروفات</span>
                </div>
              </div>
              <p className="text-3xl font-bold">{(financeStats?.summary.totalExpenses || 0).toLocaleString()} ج.م</p>
              <p className="text-sm text-white/80 mt-1">{t('finance.totalExpenses')}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Financial Health Score Card */}
      <FinancialHealthScore
        revenue={financeStats?.summary.totalPayments || 0}
        expenses={financeStats?.summary.totalExpenses || 0}
      />

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly Revenue BarChart */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              مقارنة شهرية
            </CardTitle>
          </CardHeader>
          <CardContent>
            {financeStats?.monthlyRevenue && financeStats.monthlyRevenue.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={financeStats.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} className="opacity-30" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(value: number, name: string) => {
                      if (name === 'revenue') return [`${value.toLocaleString()} ج.م`, 'الإيرادات']
                      return [`${value.toLocaleString()} ج.م`, 'المصروفات']
                    }}
                  />
                  <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} name="revenue" />
                  <Bar dataKey="expenses" fill="#f87171" radius={[4, 4, 0, 0]} name="expenses" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[280px] flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">لا توجد بيانات كافية</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment Method Distribution - Donut Chart + Details */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-600" />
              طرق الدفع
            </CardTitle>
          </CardHeader>
          <CardContent>
            {financeStats?.methodDistribution ? (
              <div className="space-y-4">
                {/* Donut Pie Chart */}
                <div className="flex justify-center">
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'نقدي', value: financeStats.methodDistribution.cash.count, total: financeStats.methodDistribution.cash.total, color: '#10b981' },
                          { name: 'بطاقة', value: financeStats.methodDistribution.card.count, total: financeStats.methodDistribution.card.total, color: '#3b82f6' },
                          { name: 'تحويل', value: financeStats.methodDistribution.transfer.count, total: financeStats.methodDistribution.transfer.total, color: '#f59e0b' },
                        ].filter(d => d.value > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={3}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {[
                          { color: '#10b981' },
                          { color: '#3b82f6' },
                          { color: '#f59e0b' },
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value: number, name: string, props: any) => [
                          `${value} عملية - ${props.payload.total.toLocaleString()} ج.م`,
                          name
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Method Details with progress bars */}
                <div className="space-y-3">
                  {(() => {
                    const dist = financeStats.methodDistribution
                    const total = dist.cash.count + dist.card.count + dist.transfer.count || 1
                    const methods = [
                      { key: 'cash', label: 'نقدي', icon: Banknote, total: dist.cash.total, count: dist.cash.count, bgClass: 'bg-emerald-500', barBg: 'bg-emerald-100 dark:bg-emerald-900/30', barFill: 'bg-emerald-500' },
                      { key: 'card', label: 'بطاقة', icon: CardIcon, total: dist.card.total, count: dist.card.count, bgClass: 'bg-blue-500', barBg: 'bg-blue-100 dark:bg-blue-900/30', barFill: 'bg-blue-500' },
                      { key: 'transfer', label: 'تحويل', icon: ArrowRightLeft, total: dist.transfer.total, count: dist.transfer.count, bgClass: 'bg-amber-500', barBg: 'bg-amber-100 dark:bg-amber-900/30', barFill: 'bg-amber-500' },
                    ]
                    return methods.map((m) => {
                      const pct = Math.round((m.count / total) * 100)
                      return (
                        <div key={m.key} className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`w-6 h-6 rounded-md ${m.bgClass} text-white flex items-center justify-center`}>
                                <m.icon className="w-3 h-3" />
                              </div>
                              <div>
                                <p className="text-xs font-medium">{m.label}</p>
                                <p className="text-[10px] text-muted-foreground">{m.count} عملية</p>
                              </div>
                            </div>
                            <div className="text-left">
                              <p className="text-xs font-bold">{m.total.toLocaleString()} ج.م</p>
                              <p className="text-[10px] text-muted-foreground">{pct}%</p>
                            </div>
                          </div>
                          <div className={`w-full h-1.5 rounded-full ${m.barBg}`}>
                            <div
                              className={`h-full rounded-full ${m.barFill} transition-all duration-500`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })
                  })()}
                </div>
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">لا توجد بيانات</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revenue vs Expenses Chart (existing) */}
      {revenueData && revenueData.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              الإيرادات مقابل المصروفات (آخر 7 أيام)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} className="opacity-30" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} name="الإيرادات" dot={false} />
                <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="المصروفات" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="payments" dir="rtl">
        <TabsList className="w-full justify-start bg-muted/50 p-1 rounded-lg">
          <TabsTrigger value="payments" className="gap-1.5 data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-gray-800">
            <CreditCard className="w-4 h-4" />
            المدفوعات
          </TabsTrigger>
          <TabsTrigger value="expenses" className="gap-1.5 data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-gray-800">
            <Receipt className="w-4 h-4" />
            المصروفات
          </TabsTrigger>
          <TabsTrigger value="cashbox" className="gap-1.5 data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-gray-800">
            <Wallet className="w-4 h-4" />
            الخزنة
          </TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="mt-4">
          <PaymentsTab />
        </TabsContent>
        <TabsContent value="expenses" className="mt-4">
          <ExpensesTab />
        </TabsContent>
        <TabsContent value="cashbox" className="mt-4">
          <CashboxTab />
        </TabsContent>
      </Tabs>
      </>
      )}
    </div>
  )
}

// ==========================================
// Financial Health Score Card
// ==========================================

function FinancialHealthScore({ revenue, expenses }: { revenue: number; expenses: number }) {
  // Score calculation:
  // 100% = expenses < 30% of revenue (excellent)
  // 50% = expenses = 60% of revenue (moderate)
  // Linear interpolation between thresholds
  const expenseRatio = revenue > 0 ? (expenses / revenue) * 100 : 0
  let score: number
  if (expenseRatio <= 30) {
    score = 100
  } else if (expenseRatio >= 80) {
    score = 15
  } else if (expenseRatio <= 60) {
    // Interpolate from 100 (at 30%) to 50 (at 60%)
    score = Math.round(100 - ((expenseRatio - 30) / 30) * 50)
  } else {
    // Interpolate from 50 (at 60%) to 15 (at 80%)
    score = Math.round(50 - ((expenseRatio - 60) / 20) * 35)
  }
  score = Math.max(0, Math.min(100, score))

  // Color based on score
  const getColor = (s: number) => {
    if (s >= 75) return { stroke: '#10b981', text: 'text-emerald-600 dark:text-emerald-400', label: 'ممتاز', bg: 'bg-emerald-50 dark:bg-emerald-900/20' }
    if (s >= 50) return { stroke: '#f59e0b', text: 'text-amber-600 dark:text-amber-400', label: 'متوسط', bg: 'bg-amber-50 dark:bg-amber-900/20' }
    return { stroke: '#ef4444', text: 'text-red-600 dark:text-red-400', label: 'يحتاج انتباه', bg: 'bg-red-50 dark:bg-red-900/20' }
  }

  const colorInfo = getColor(score)

  // SVG circular gauge
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  const getExplanation = () => {
    if (score >= 75) return 'العيادة في وضع مالي ممتاز. المصروفات أقل من 40% من الإيرادات، مما يعني هوامش ربح صحية.'
    if (score >= 50) return 'الوضع المالي متوسط. المصروفات تمثل نسبة معقولة من الإيرادات، لكن يمكن تحسين الهوامش.'
    return 'الوضع المالي يحتاج انتباه. المصروفات مرتفعة مقارنة بالإيرادات. يُنصح بمراجعة النفقات وزيادة الإيرادات.'
  }

  return (
    <Card className="shadow-sm border-0 overflow-hidden">
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row items-center gap-6 p-6">
          {/* Circular gauge */}
          <div className="relative shrink-0">
            <svg width="130" height="130" viewBox="0 0 130 130" className="-rotate-90">
              {/* Background circle */}
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-gray-100 dark:text-gray-800"
              />
              {/* Progress circle */}
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke={colorInfo.stroke}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-bold ${colorInfo.text}`}>{score}</span>
              <span className="text-[10px] text-muted-foreground">من 100</span>
            </div>
          </div>

          {/* Text info */}
          <div className="flex-1 text-center sm:text-right">
            <div className="flex items-center gap-2 justify-center sm:justify-start mb-2">
              <Shield className="w-5 h-5 text-emerald-600" />
              <h3 className="text-lg font-bold">التقييم المالي</h3>
            </div>
            <div className="flex items-center gap-2 justify-center sm:justify-start mb-3">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${colorInfo.bg} ${colorInfo.text}`}>
                {colorInfo.label}
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {getExplanation()}
            </p>
            <div className="flex items-center gap-4 mt-3 justify-center sm:justify-start">
              <div className="text-xs text-muted-foreground">
                <span>نسبة المصروفات: </span>
                <span className={`font-bold ${colorInfo.text}`}>{expenseRatio.toFixed(1)}%</span>
              </div>
              <div className="text-xs text-muted-foreground">
                <span>هامش الربح: </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{(100 - expenseRatio).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ==========================================
// Payments Tab with Receipt Button
// ==========================================

function PaymentsTab() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [receiptPayment, setReceiptPayment] = useState<any>(null)

  const { data: payments, isLoading } = useQuery({
    queryKey: ['payments', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/payments?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...data, clinicId: currentClinicId }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      queryClient.invalidateQueries({ queryKey: ['finance-summary'] })
      queryClient.invalidateQueries({ queryKey: ['finance-stats'] })
      setShowForm(false)
      toast({ title: 'تم إضافة الدفعة بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const statusLabels: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'معلق', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
    PARTIAL: { label: 'جزئي', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
    PAID: { label: 'مدفوع', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    REFUNDED: { label: 'مسترد', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">المدفوعات</h3>
        <div className="flex items-center gap-2">
          <ExportButton
            data={(payments || []).map((p: any) => ({
              patientName: p.patient?.name || '-',
              amount: p.amount || 0,
              paid: p.paid || 0,
              remaining: p.remaining || 0,
              method: p.method === 'cash' ? 'نقدي' : p.method === 'card' ? 'بطاقة' : 'تحويل',
              status: statusLabels[p.status]?.label || p.status,
            }))}
            filename={`المدفوعات_${new Date().toISOString().split('T')[0]}`}
            columns={[
              { key: 'patientName', label: 'المريض' },
              { key: 'amount', label: 'المبلغ' },
              { key: 'paid', label: 'المدفوع' },
              { key: 'remaining', label: 'المتبقي' },
              { key: 'method', label: 'الطريقة' },
              { key: 'status', label: 'الحالة' },
            ]}
          />
          <Button
            variant="outline"
            className="gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
            onClick={() => setShowForm(true)}
          >
            <Plus className="w-4 h-4" />
            إضافة دفعة سريعة
          </Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4 ml-1" />
            إضافة دفعة
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : !payments || payments.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="py-12 text-center text-muted-foreground">
            <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>لا توجد مدفوعات</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/20 dark:via-teal-950/20 dark:to-emerald-950/20">
                  <TableHead>المريض</TableHead>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>المدفوع</TableHead>
                  <TableHead>المتبقي</TableHead>
                  <TableHead>الطريقة</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead className="text-center">إيصال</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(payments || []).map((p: any, idx: number) => {
                  const status = statusLabels[p.status] || statusLabels.PENDING
                  return (
                    <TableRow key={p.id} className={idx % 2 === 1 ? 'bg-muted/30' : ''}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">
                            {(p.patient?.name || '-').charAt(0)}
                          </div>
                          {p.patient?.name || '-'}
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">{p.amount?.toLocaleString()} ج.م</TableCell>
                      <TableCell className="text-green-600 dark:text-green-400 font-medium">{p.paid?.toLocaleString()} ج.م</TableCell>
                      <TableCell className="text-red-600 dark:text-red-400 font-medium">{p.remaining?.toLocaleString()} ج.م</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {p.method === 'cash' ? <Banknote className="w-3.5 h-3.5 text-emerald-500" /> :
                           p.method === 'card' ? <CardIcon className="w-3.5 h-3.5 text-blue-500" /> :
                           <ArrowRightLeft className="w-3.5 h-3.5 text-amber-500" />}
                          {p.method === 'cash' ? 'نقدي' : p.method === 'card' ? 'بطاقة' : 'تحويل'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-block text-xs px-2.5 py-1 rounded-full font-medium ${status.className}`}>
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                          onClick={() => setReceiptPayment(p)}
                        >
                          <FileText className="w-4 h-4" />
                          <span className="text-xs">إيصال</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <PaymentFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        onSubmit={(data) => createMutation.mutate(data)}
        isPending={createMutation.isPending}
      />

      {/* Receipt Dialog */}
      <ReceiptDialog
        payment={receiptPayment}
        open={!!receiptPayment}
        onOpenChange={(open) => { if (!open) setReceiptPayment(null) }}
      />
    </>
  )
}

// ==========================================
// Receipt Dialog (Quick Invoice/Receipt)
// ==========================================

function ReceiptDialog({ payment, open, onOpenChange }: {
  payment: any
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { token, currentClinicId } = useAuthStore()
  const [isGenerating, setIsGenerating] = useState(false)

  // Fetch clinic info for the receipt
  const { data: clinics } = useQuery({
    queryKey: ['clinics-list'],
    queryFn: async () => {
      const res = await fetch('/api/clinics?all=true', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!token,
  })

  const clinic = (clinics || []).find((c: any) => c.id === currentClinicId) || (clinics || [])[0]

  const methodLabels: Record<string, string> = { cash: 'نقدي', card: 'بطاقة', transfer: 'تحويل' }
  const statusLabels: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'معلق', className: 'bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700' },
    PARTIAL: { label: 'جزئي', className: 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-700' },
    PAID: { label: 'مدفوع', className: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700' },
    REFUNDED: { label: 'مسترد', className: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700' },
  }

  const receiptNumber = payment ? `REC-${payment.id?.slice(-6).toUpperCase() || '000000'}` : 'REC-000000'
  const status = payment ? (statusLabels[payment.status] || statusLabels.PENDING) : statusLabels.PENDING
  const dateStr = payment
    ? (payment.paidAt
        ? new Date(payment.paidAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })
        : new Date(payment.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }))
    : ''

  const handleDownloadPDF = useCallback(() => {
    if (!payment) return
    setIsGenerating(true)
    try {
      generateInvoicePDF({
        receiptNumber,
        amount: payment.amount || 0,
        paid: payment.paid || 0,
        remaining: payment.remaining || 0,
        method: payment.method || 'cash',
        methodLabel: methodLabels[payment.method] || '-',
        status: payment.status || 'PENDING',
        statusLabel: status.label,
        statusColor: '',
        notes: payment.notes,
        date: dateStr,
        createdAt: payment.createdAt,
        patientName: payment.patient?.name || '-',
        patientPhone: payment.patient?.phone,
        clinicName: clinic?.name || 'عيادة الأسنان',
        clinicNameEn: clinic?.nameEn || 'Dental Clinic',
        clinicPhone: clinic?.phone,
        clinicAddress: clinic?.address,
      })
      toast({ title: 'جاري إنشاء ملف PDF' })
    } catch {
      toast({ title: 'خطأ في إنشاء PDF', variant: 'destructive' })
    } finally {
      setTimeout(() => setIsGenerating(false), 1500)
    }
  }, [payment, receiptNumber, dateStr, status, clinic])

  const handleDownloadHTML = useCallback(() => {
    if (!payment) return
    downloadInvoiceHTML({
      receiptNumber,
      amount: payment.amount || 0,
      paid: payment.paid || 0,
      remaining: payment.remaining || 0,
      method: payment.method || 'cash',
      methodLabel: methodLabels[payment.method] || '-',
      status: payment.status || 'PENDING',
      statusLabel: status.label,
      statusColor: '',
      notes: payment.notes,
      date: dateStr,
      createdAt: payment.createdAt,
      patientName: payment.patient?.name || '-',
      patientPhone: payment.patient?.phone,
      clinicName: clinic?.name || 'عيادة الأسنان',
      clinicNameEn: clinic?.nameEn || 'Dental Clinic',
      clinicPhone: clinic?.phone,
      clinicAddress: clinic?.address,
    })
    toast({ title: 'تم تحميل الإيصال' })
  }, [payment, receiptNumber, dateStr, status, clinic])

  const handleShare = useCallback(() => {
    if (!payment) return
    const text = `إيصال دفع - ${receiptNumber}\nالمريض: ${payment.patient?.name || '-'}\nالمبلغ: ${payment.amount?.toLocaleString()} ج.م\nالمدفوع: ${payment.paid?.toLocaleString()} ج.م\nالتاريخ: ${dateStr}`
    if (navigator.share) {
      navigator.share({ title: `إيصال ${receiptNumber}`, text }).catch(() => {})
    } else {
      navigator.clipboard.writeText(text).then(() => {
        toast({ title: 'تم نسخ الإيصال إلى الحافظة' })
      }).catch(() => {
        toast({ title: 'فشل نسخ الإيصال', variant: 'destructive' })
      })
    }
  }, [payment, receiptNumber, dateStr])

  if (!payment) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md no-print-dialog" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            إيصال دفع
          </DialogTitle>
          <DialogDescription className="sr-only">إيصال دفع للمعاينة والطباعة والتحميل</DialogDescription>
        </DialogHeader>

        {/* Receipt Content - uses the InvoiceTemplate component */}
        <div id="receipt-content" className="receipt-print-area max-h-[65vh] overflow-y-auto custom-scrollbar">
          <InvoiceTemplate
            receiptNumber={receiptNumber}
            amount={payment.amount || 0}
            paid={payment.paid || 0}
            remaining={payment.remaining || 0}
            method={payment.method || 'cash'}
            methodLabel={methodLabels[payment.method] || '-'}
            status={payment.status || 'PENDING'}
            statusLabel={status.label}
            statusClassName={status.className}
            notes={payment.notes}
            date={dateStr}
            patientName={payment.patient?.name || '-'}
            patientPhone={payment.patient?.phone}
            clinicName={clinic?.name || 'عيادة الأسنان'}
            clinicNameEn={clinic?.nameEn || 'Dental Clinic'}
            clinicPhone={clinic?.phone}
            clinicAddress={clinic?.address}
          />
        </div>

        <DialogFooter className="gap-2 no-print flex-row flex-wrap">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إغلاق
          </Button>
          <Button
            variant="outline"
            className="gap-1.5 text-teal-600 border-teal-200 hover:bg-teal-50 dark:border-teal-800 dark:hover:bg-teal-900/20"
            onClick={handleShare}
          >
            <Share2 className="w-4 h-4" />
            مشاركة
          </Button>
          <Button
            variant="outline"
            className="gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-900/20"
            onClick={handleDownloadHTML}
          >
            <Download className="w-4 h-4" />
            تحميل
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
            onClick={handleDownloadPDF}
            disabled={isGenerating}
          >
            <Printer className="w-4 h-4" />
            {isGenerating ? 'جاري الإنشاء...' : 'طباعة PDF'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ==========================================
// Enhanced Payment Form Dialog
// ==========================================

function PaymentFormDialog({ open, onOpenChange, onSubmit, isPending }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSubmit: (d: any) => void; isPending: boolean
}) {
  const { token, currentClinicId } = useAuthStore()
  const [form, setForm] = useState({ patientId: '', serviceId: '', amount: 0, paid: 0, method: 'cash', notes: '' })
  const [patientSearch, setPatientSearch] = useState('')

  const { data: patients } = useQuery({
    queryKey: ['patients-list', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/patients?clinicId=${currentClinicId}&limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const d = await res.json()
      return d.patients || d || []
    },
    enabled: !!currentClinicId,
  })

  const { data: services } = useQuery({
    queryKey: ['services-list', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/services?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  // Filter patients by search
  const filteredPatients = useMemo(() => {
    const all = patients || []
    if (!patientSearch.trim()) return all
    const q = patientSearch.toLowerCase()
    return all.filter((p: any) =>
      p.name?.toLowerCase().includes(q) || p.phone?.includes(q)
    )
  }, [patients, patientSearch])

  // Selected service for price preview
  const selectedService = useMemo(() => {
    if (!form.serviceId) return null
    return (services || []).find((s: any) => s.id === form.serviceId) || null
  }, [services, form.serviceId])

  // Selected patient for preview
  const selectedPatient = useMemo(() => {
    if (!form.patientId) return null
    return (patients || []).find((p: any) => p.id === form.patientId) || null
  }, [patients, form.patientId])

  // Auto-fill amount from service price
  const handleServiceChange = (serviceId: string) => {
    const svc = (services || []).find((s: any) => s.id === serviceId)
    if (svc) {
      setForm(prev => ({ ...prev, serviceId, amount: svc.price }))
    } else {
      setForm(prev => ({ ...prev, serviceId }))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({ ...form, remaining: form.amount - form.paid })
  }

  // Reset form on close
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setForm({ patientId: '', serviceId: '', amount: 0, paid: 0, method: 'cash', notes: '' })
      setPatientSearch('')
    }
    onOpenChange(open)
  }

  const paymentMethods = [
    { value: 'cash', label: 'نقدي', icon: Banknote, color: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800' },
    { value: 'card', label: 'بطاقة', icon: CardIcon, color: 'text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-900/20 dark:border-blue-800' },
    { value: 'transfer', label: 'تحويل', icon: ArrowRightLeft, color: 'text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800' },
  ]

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600" />
            دفعة جديدة
          </DialogTitle>
          <DialogDescription className="sr-only">نموذج إضافة دفعة جديدة مع اختيار الخدمة والمريض</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Patient Search + Select */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-600" />
              المريض
            </Label>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم أو الهاتف..."
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                className="pr-9 mb-2"
              />
            </div>
            <Select value={form.patientId} onValueChange={(v) => setForm({ ...form, patientId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="اختر المريض" />
              </SelectTrigger>
              <SelectContent className="max-h-48">
                {filteredPatients.map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[10px] font-bold">
                        {p.name?.charAt(0)}
                      </div>
                      <span>{p.name}</span>
                      {p.phone && <span className="text-muted-foreground text-xs" dir="ltr">{p.phone}</span>}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedPatient && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                <div className="w-8 h-8 rounded-full bg-emerald-200 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-sm font-bold">
                  {selectedPatient.name?.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{selectedPatient.name}</p>
                  {selectedPatient.phone && <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70" dir="ltr">{selectedPatient.phone}</p>}
                </div>
              </div>
            )}
          </div>

          {/* Service Selection */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
              الخدمة
            </Label>
            <Select value={form.serviceId} onValueChange={handleServiceChange}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الخدمة (اختياري)" />
              </SelectTrigger>
              <SelectContent className="max-h-48">
                {(services || []).map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>
                    <div className="flex items-center justify-between gap-3 w-full">
                      <span>{s.name}</span>
                      <span className="text-xs text-emerald-600 font-semibold">{s.price?.toLocaleString()} ج.م</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedService && (
              <div className="p-2.5 rounded-lg bg-gradient-to-l from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-medium">{selectedService.name}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {selectedService.duration && (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {selectedService.duration} دقيقة
                      </span>
                    )}
                    <span className="font-bold text-emerald-600">{selectedService.price?.toLocaleString()} ج.م</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Amount and Paid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>المبلغ</Label>
              <div className="relative">
                <Input
                  type="number"
                  value={form.amount || ''}
                  onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })}
                  dir="ltr"
                  placeholder="0"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">ج.م</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label>المدفوع</Label>
              <div className="relative">
                <Input
                  type="number"
                  value={form.paid || ''}
                  onChange={(e) => setForm({ ...form, paid: parseFloat(e.target.value) || 0 })}
                  dir="ltr"
                  placeholder="0"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">ج.م</span>
              </div>
            </div>
          </div>

          {/* Remaining display */}
          {form.amount > 0 && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-orange-50 dark:bg-orange-900/15 border border-orange-200 dark:border-orange-800">
              <span className="text-xs text-orange-600 dark:text-orange-400">المتبقي</span>
              <span className="text-sm font-bold text-orange-600 dark:text-orange-400">{(form.amount - form.paid).toLocaleString()} ج.م</span>
            </div>
          )}

          {/* Payment Method Selection with icons */}
          <div className="space-y-2">
            <Label>طريقة الدفع</Label>
            <div className="grid grid-cols-3 gap-2">
              {paymentMethods.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setForm({ ...form, method: m.value })}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all duration-200 ${
                    form.method === m.value
                      ? m.color + ' ring-1 ring-offset-1'
                      : 'border-transparent bg-muted/30 hover:bg-muted/50'
                  }`}
                >
                  <m.icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="ملاحظات إضافية..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending || !form.patientId}>
              {isPending ? 'جاري الحفظ...' : 'إنشاء الدفعة'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ==========================================
// Expenses Tab
// ==========================================

// ==========================================
// Expense Categories
// ==========================================

const EXPENSE_CATEGORIES = [
  { value: 'rent', label: 'إيجار', labelEn: 'Rent', icon: Building2Icon, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  { value: 'utilities', label: 'مرافق', labelEn: 'Utilities', icon: Zap, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  { value: 'supplies', label: 'مستلزمات', labelEn: 'Supplies', icon: Package, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  { value: 'salary', label: 'رواتب', labelEn: 'Salaries', icon: DollarSign, color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  { value: 'maintenance', label: 'صيانة', labelEn: 'Maintenance', icon: Wrench, color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  { value: 'marketing', label: 'تسويق', labelEn: 'Marketing', icon: Megaphone, color: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400' },
  { value: 'insurance', label: 'تأمين', labelEn: 'Insurance', icon: Shield, color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400' },
  { value: 'general', label: 'عام', labelEn: 'General', icon: Receipt, color: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400' },
]

const CATEGORY_COLORS_MAP: Record<string, string> = {
  rent: '#3b82f6',
  utilities: '#f59e0b',
  supplies: '#10b981',
  salary: '#8b5cf6',
  maintenance: '#f97316',
  marketing: '#ec4899',
  insurance: '#06b6d4',
  general: '#6b7280',
}

function ExpensesTab() {
  const { token, currentClinicId } = useAuthStore()
  const { t, language } = useLanguageStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  const { data: expenses, isLoading } = useQuery({
    queryKey: ['expenses', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/expenses?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...data, clinicId: currentClinicId }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      queryClient.invalidateQueries({ queryKey: ['finance-summary'] })
      queryClient.invalidateQueries({ queryKey: ['finance-stats'] })
      setShowForm(false)
      toast({ title: 'تم إضافة المصروف بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  // Filtered expenses by category
  const filteredExpenses = useMemo(() => {
    if (!expenses) return []
    if (categoryFilter === 'all') return expenses
    return expenses.filter((e: any) => (e.category || 'general') === categoryFilter)
  }, [expenses, categoryFilter])

  // Expense stats
  const expenseStats = useMemo(() => {
    const all = expenses || []
    const totalExpenses = all.reduce((sum: number, e: any) => sum + (e.amount || 0), 0)
    const now = new Date()
    const thisMonth = all.filter((e: any) => {
      const d = new Date(e.date)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    const thisMonthTotal = thisMonth.reduce((sum: number, e: any) => sum + (e.amount || 0), 0)
    const daysInMonth = now.getDate()
    const dailyAvg = daysInMonth > 0 ? thisMonthTotal / daysInMonth : 0
    return { totalExpenses, thisMonthTotal, dailyAvg }
  }, [expenses])

  // Category breakdown for donut chart
  const categoryBreakdown = useMemo(() => {
    const all = expenses || []
    const map: Record<string, number> = {}
    for (const e of all) {
      const cat = e.category || 'general'
      map[cat] = (map[cat] || 0) + (e.amount || 0)
    }
    return Object.entries(map).map(([key, value]) => ({
      name: language === 'en'
        ? EXPENSE_CATEGORIES.find(c => c.value === key)?.labelEn || key
        : EXPENSE_CATEGORIES.find(c => c.value === key)?.label || key,
      value,
      color: CATEGORY_COLORS_MAP[key] || '#6b7280',
      key,
    })).sort((a, b) => b.value - a.value)
  }, [expenses, language])

  const getCategoryLabel = (cat: string) => {
    const found = EXPENSE_CATEGORIES.find(c => c.value === cat)
    if (!found) return cat
    return language === 'en' ? found.labelEn : found.label
  }

  const getCategoryIcon = (cat: string) => {
    const found = EXPENSE_CATEGORIES.find(c => c.value === cat)
    return found?.icon || Receipt
  }

  const getCategoryColor = (cat: string) => {
    const found = EXPENSE_CATEGORIES.find(c => c.value === cat)
    return found?.color || 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">{t('expenses.totalExpenses')}</h3>
        <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 ml-1" />
          {t('expenses.addExpense')}
        </Button>
      </div>

      {/* Expense Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <Card className="overflow-hidden border-0 shadow-sm">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-red-400 to-red-500 p-4 text-white">
              <p className="text-2xl font-bold">{expenseStats.totalExpenses.toLocaleString()} ج.م</p>
              <p className="text-sm text-white/80">{t('expenses.totalExpenses')}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-0 shadow-sm">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-orange-400 to-orange-500 p-4 text-white">
              <p className="text-2xl font-bold">{expenseStats.thisMonthTotal.toLocaleString()} ج.م</p>
              <p className="text-sm text-white/80">{t('expenses.thisMonth')}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-0 shadow-sm">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-4 text-white">
              <p className="text-2xl font-bold">{Math.round(expenseStats.dailyAvg).toLocaleString()} ج.م</p>
              <p className="text-sm text-white/80">{t('expenses.averageDaily')}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Filter + Category Breakdown Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Category Filter */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder={t('expenses.category')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{language === 'en' ? 'All Categories' : 'جميع الفئات'}</SelectItem>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    <div className="flex items-center gap-2">
                      <cat.icon className="w-3.5 h-3.5" />
                      {language === 'en' ? cat.labelEn : cat.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Category Breakdown Mini Donut Chart */}
        {categoryBreakdown.length > 0 && (
          <Card className="shadow-sm">
            <CardHeader className="pb-1 pt-3 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                {language === 'en' ? 'Category Breakdown' : 'توزيع الفئات'}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-24 h-24 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={25}
                        outerRadius={40}
                        paddingAngle={2}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {categoryBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                  {categoryBreakdown.slice(0, 4).map((item) => {
                    const total = expenseStats.totalExpenses || 1
                    const pct = Math.round((item.value / total) * 100)
                    return (
                      <div key={item.key} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="truncate">{item.name}</span>
                        </div>
                        <span className="font-medium tabular-nums">{pct}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Expenses Table */}
      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : !filteredExpenses || filteredExpenses.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="py-12 text-center text-muted-foreground">
            <Receipt className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>{language === 'en' ? 'No expenses' : 'لا توجد مصروفات'}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/20 dark:via-teal-950/20 dark:to-emerald-950/20">
                  <TableHead>{t('expenses.amount')}</TableHead>
                  <TableHead>{t('expenses.category')}</TableHead>
                  <TableHead>{t('expenses.description')}</TableHead>
                  <TableHead>{t('expenses.date')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExpenses.map((e: any, idx: number) => {
                  const cat = e.category || 'general'
                  const CatIcon = getCategoryIcon(cat)
                  return (
                    <TableRow key={e.id} className={idx % 2 === 1 ? 'bg-muted/30' : ''}>
                      <TableCell className="font-medium text-red-600 dark:text-red-400">{e.amount?.toLocaleString()} ج.م</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full font-medium ${getCategoryColor(cat)}`}>
                          <CatIcon className="w-3 h-3" />
                          {getCategoryLabel(cat)}
                        </span>
                      </TableCell>
                      <TableCell>{e.description || '-'}</TableCell>
                      <TableCell>{e.date ? new Date(e.date).toLocaleDateString('ar') : '-'}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <ExpenseFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        onSubmit={(data) => createMutation.mutate(data)}
        isPending={createMutation.isPending}
      />
    </>
  )
}

// ==========================================
// Expense Form Dialog
// ==========================================

function ExpenseFormDialog({ open, onOpenChange, onSubmit, isPending }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSubmit: (d: any) => void; isPending: boolean
}) {
  const { language } = useLanguageStore()
  const [form, setForm] = useState({ amount: 0, category: 'general', description: '', date: new Date().toISOString().split('T')[0] })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600" />
            {language === 'en' ? 'Add Expense' : 'إضافة مصروف'}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {language === 'en' ? 'Form to add a new expense' : 'نموذج إضافة مصروف جديد'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Amount *' : 'المبلغ *'}</Label>
              <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} dir="ltr" required />
            </div>
            <div className="space-y-2">
              <Label>{language === 'en' ? 'Date' : 'التاريخ'}</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} dir="ltr" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{language === 'en' ? 'Category' : 'الفئة'}</Label>
            <div className="grid grid-cols-2 gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const isSelected = form.category === cat.value
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setForm({ ...form, category: cat.value })}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-500'
                        : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                    }`}
                  >
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md ${cat.color}`}>
                      <cat.icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{language === 'en' ? cat.labelEn : cat.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="space-y-2">
            <Label>{language === 'en' ? 'Description' : 'الوصف'}</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {language === 'en' ? 'Cancel' : 'إلغاء'}
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? '...' : language === 'en' ? 'Create' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ==========================================
// Cashbox Tab
// ==========================================

function CashboxTab() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showCloseDialog, setShowCloseDialog] = useState(false)
  const [closeNotes, setCloseNotes] = useState('')

  const { data: cashboxes, isLoading } = useQuery({
    queryKey: ['cashbox', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/cashbox?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const { data: summary } = useQuery({
    queryKey: ['finance-summary', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/dashboard?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return null
      return res.json()
    },
    enabled: !!currentClinicId,
  })

  const openCashboxMutation = useMutation({
    mutationFn: async (data: { openingBalance: number }) => {
      const res = await fetch('/api/cashbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...data, clinicId: currentClinicId }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cashbox'] })
      queryClient.invalidateQueries({ queryKey: ['finance-summary'] })
      toast({ title: 'تم فتح الخزنة' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const closeCashboxMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/cashbox/close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ clinicId: currentClinicId, notes: closeNotes }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cashbox'] })
      queryClient.invalidateQueries({ queryKey: ['finance-summary'] })
      setShowCloseDialog(false)
      setCloseNotes('')
      toast({ title: 'تم إغلاق اليومية بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const [openingBalance, setOpeningBalance] = useState(0)

  // Find today's open cashbox
  const todayCashbox = (cashboxes || []).find((c: any) => {
    if (!c.date) return false
    const d = new Date(c.date)
    const today = new Date()
    return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
  })

  const todayOpening = todayCashbox?.openingBalance || 0
  const todayIncome = summary?.revenueToday || todayCashbox?.totalIncome || 0
  const todayExpenses = summary?.expensesToday || todayCashbox?.totalExpense || 0
  const todayClosing = todayOpening + todayIncome - todayExpenses
  const hasOpenCashbox = (cashboxes || []).some((c: any) => !c.isClosed)

  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3">
        <h3 className="text-lg font-semibold">الخزنة</h3>
        <div className="flex items-center gap-2 flex-wrap">
          <Input
            type="number"
            placeholder="رصيد الافتتاح"
            value={openingBalance || ''}
            onChange={(e) => setOpeningBalance(parseFloat(e.target.value) || 0)}
            dir="ltr"
            className="w-36"
          />
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => openCashboxMutation.mutate({ openingBalance })}
            disabled={openCashboxMutation.isPending}
          >
            فتح خزنة
          </Button>
          {hasOpenCashbox && (
            <Button
              variant="outline"
              className="gap-1.5 border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => setShowCloseDialog(true)}
            >
              <Lock className="w-4 h-4" />
              إغلاق اليومية
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : !cashboxes || cashboxes.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="py-12 text-center text-muted-foreground">
            <Wallet className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>لا توجد سجلات خزنة</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/20 dark:via-teal-950/20 dark:to-emerald-950/20">
                  <TableHead>التاريخ</TableHead>
                  <TableHead>رصيد الافتتاح</TableHead>
                  <TableHead>الإيرادات</TableHead>
                  <TableHead>المصروفات</TableHead>
                  <TableHead>رصيد الإقفال</TableHead>
                  <TableHead>الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(cashboxes || []).map((c: any, idx: number) => (
                  <TableRow key={c.id} className={idx % 2 === 1 ? 'bg-muted/30' : ''}>
                    <TableCell>{c.date ? new Date(c.date).toLocaleDateString('ar') : '-'}</TableCell>
                    <TableCell>{c.openingBalance?.toLocaleString()} ج.م</TableCell>
                    <TableCell className="text-green-600 dark:text-green-400">{c.totalIncome?.toLocaleString()} ج.م</TableCell>
                    <TableCell className="text-red-600 dark:text-red-400">{c.totalExpense?.toLocaleString()} ج.م</TableCell>
                    <TableCell>{c.closingBalance?.toLocaleString() || '-'} ج.م</TableCell>
                    <TableCell>
                      {c.isClosed ? (
                        <Badge variant="secondary" className="gap-1">
                          <Lock className="w-3 h-3" />
                          تم إغلاق اليومية
                        </Badge>
                      ) : (
                        <Badge variant="default" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          مفتوحة
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Daily Closing Dialog */}
      <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>إغلاق اليومية</DialogTitle>
            <DialogDescription className="sr-only">تأكيد إغلاق يومية الخزنة</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-3 p-4 rounded-lg bg-muted/50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">رصيد الافتتاح</span>
                <span className="font-semibold">{todayOpening.toLocaleString()} ج.م</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">إجمالي الإيرادات</span>
                <span className="font-semibold text-green-600 dark:text-green-400">+{todayIncome.toLocaleString()} ج.م</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">إجمالي المصروفات</span>
                <span className="font-semibold text-red-600 dark:text-red-400">-{todayExpenses.toLocaleString()} ج.م</span>
              </div>
              <div className="border-t pt-3 flex items-center justify-between">
                <span className="font-medium">رصيد الإقفال</span>
                <span className="text-lg font-bold">{todayClosing.toLocaleString()} ج.م</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label>ملاحظات</Label>
              <Textarea
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder="ملاحظات إضافية (اختياري)"
                rows={2}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCloseDialog(false)}>
                إلغاء
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white"
                disabled={closeCashboxMutation.isPending}
                onClick={() => closeCashboxMutation.mutate()}
              >
                {closeCashboxMutation.isPending ? 'جاري الإغلاق...' : 'تأكيد الإغلاق'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
