'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DollarSign,
  Plus,
  CheckCircle2,
  Wallet,
  Users,
  TrendingUp,
  Timer,
  CalendarDays,
  Receipt,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function PayrollPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())

  const { data: payrolls, isLoading } = useQuery({
    queryKey: ['payroll', currentClinicId, month, year],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        month: month.toString(),
        year: year.toString(),
      })
      const res = await fetch(`/api/payroll?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...data, clinicId: currentClinicId }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] })
      setShowForm(false)
      toast({ title: 'تم إنشاء كشف الرواتب بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const payMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/payroll/${id}/pay`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('فشل')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] })
      toast({ title: 'تم تسجيل الدفع بنجاح' })
    },
  })

  const months = [
    { value: 1, label: 'يناير' }, { value: 2, label: 'فبراير' }, { value: 3, label: 'مارس' },
    { value: 4, label: 'أبريل' }, { value: 5, label: 'مايو' }, { value: 6, label: 'يونيو' },
    { value: 7, label: 'يوليو' }, { value: 8, label: 'أغسطس' }, { value: 9, label: 'سبتمبر' },
    { value: 10, label: 'أكتوبر' }, { value: 11, label: 'نوفمبر' }, { value: 12, label: 'ديسمبر' },
  ]

  // Computed stats
  const stats = useMemo(() => {
    if (!payrolls || payrolls.length === 0) {
      return { totalPayroll: 0, paidCount: 0, pendingCount: 0, avgSalary: 0, paidProgress: 0 }
    }
    const totalPayroll = payrolls.reduce((sum: number, p: any) => sum + (p.netSalary || 0), 0)
    const paidCount = payrolls.filter((p: any) => p.status === 'PAID').length
    const pendingCount = payrolls.filter((p: any) => p.status !== 'PAID').length
    const avgSalary = payrolls.length > 0 ? totalPayroll / payrolls.length : 0
    const paidProgress = payrolls.length > 0 ? Math.round((paidCount / payrolls.length) * 100) : 0
    return { totalPayroll, paidCount, pendingCount, avgSalary, paidProgress }
  }, [payrolls])

  // Totals for table footer
  const totals = useMemo(() => {
    if (!payrolls || payrolls.length === 0) {
      return { baseSalary: 0, commission: 0, deductions: 0, netSalary: 0 }
    }
    return {
      baseSalary: payrolls.reduce((sum: number, p: any) => sum + (p.baseSalary || 0), 0),
      commission: payrolls.reduce((sum: number, p: any) => sum + (p.commission || 0), 0),
      deductions: payrolls.reduce((sum: number, p: any) => sum + (p.deductions || 0), 0),
      netSalary: payrolls.reduce((sum: number, p: any) => sum + (p.netSalary || 0), 0),
    }
  }, [payrolls])

  // Arabic month/year display
  const arabicMonthYear = `${months.find(m => m.value === month)?.label || ''} ${year}`

  // Avatar color determinism
  const getAvatarColor = (name: string) => {
    const colors = [
      'from-emerald-400 to-emerald-600',
      'from-teal-400 to-teal-600',
      'from-cyan-400 to-cyan-600',
      'from-green-400 to-green-600',
      'from-amber-400 to-amber-600',
      'from-violet-400 to-violet-600',
    ]
    let hash = 0
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return colors[Math.abs(hash) % colors.length]
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">الرواتب</h2>
          <p className="text-sm text-muted-foreground mt-1">
            إدارة كشوف رواتب الموظفين • {arabicMonthYear}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={month.toString()} onValueChange={(v) => setMonth(parseInt(v))}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value) || new Date().getFullYear())}
            dir="ltr"
            className="w-24"
          />
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4 ml-1" />
            إنشاء كشف
          </Button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold">{stats.totalPayroll.toLocaleString()}</p>
              <p className="text-sm text-white/80">إجمالي الرواتب (ر.س)</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold">{stats.paidCount}</p>
              <p className="text-sm text-white/80">مدفوع</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-amber-500 to-amber-600 p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <Timer className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold">{stats.pendingCount}</p>
              <p className="text-sm text-white/80">معلق</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-teal-500 to-teal-600 p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold">{Math.round(stats.avgSalary).toLocaleString()}</p>
              <p className="text-sm text-white/80">متوسط الراتب (ر.س)</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Progress */}
      {payrolls && payrolls.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-medium">تقدم الدفع</span>
              </div>
              <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {stats.paidCount} / {payrolls.length} موظف
              </span>
            </div>
            <Progress value={stats.paidProgress} className="h-3 bg-emerald-100 dark:bg-emerald-900/30 [&>div]:bg-gradient-to-l [&>div]:from-emerald-500 [&>div]:to-green-500" />
            <p className="text-xs text-muted-foreground mt-2">
              {stats.paidProgress}% من الرواتب تم دفعها
            </p>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
      ) : !payrolls || payrolls.length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto mb-4">
              <DollarSign className="w-10 h-10 text-emerald-300 dark:text-emerald-600" />
            </div>
            <p className="text-lg font-medium text-muted-foreground mb-2">لا توجد كشوف رواتب</p>
            <p className="text-sm text-muted-foreground/70">قم بإنشاء كشف رواتب لشهر {arabicMonthYear}</p>
            <Button
              className="mt-4 bg-emerald-600 hover:bg-emerald-700"
              onClick={() => setShowForm(true)}
            >
              <Plus className="w-4 h-4 ml-1" />
              إنشاء كشف رواتب
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-white dark:bg-gray-900/50 overflow-hidden shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-900/20 dark:via-teal-900/20 dark:to-emerald-900/20 hover:from-emerald-50 hover:via-teal-50 hover:to-emerald-50 dark:hover:from-emerald-900/20 dark:hover:via-teal-900/20 dark:hover:to-emerald-900/20">
                <TableHead className="font-semibold">الموظف</TableHead>
                <TableHead className="font-semibold">الراتب الأساسي</TableHead>
                <TableHead className="font-semibold">العمولة</TableHead>
                <TableHead className="font-semibold">الخصومات</TableHead>
                <TableHead className="font-semibold">صافي الراتب</TableHead>
                <TableHead className="font-semibold">الحالة</TableHead>
                <TableHead className="font-semibold">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payrolls.map((p: any, index: number) => {
                const empName = p.employee?.user?.name || p.employee?.name || '-'
                const firstLetter = empName !== '-' ? empName.charAt(0) : '؟'
                const avatarGradient = getAvatarColor(empName)
                return (
                  <TableRow
                    key={p.id}
                    className={`
                      transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10
                      ${index % 2 === 1 ? 'bg-muted/30 dark:bg-muted/10' : ''}
                    `}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white text-sm font-bold shadow-sm`}>
                          {firstLetter}
                        </div>
                        <span>{empName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">{p.baseSalary?.toLocaleString()} ر.س</TableCell>
                    <TableCell className="text-green-600 dark:text-green-400 tabular-nums">{p.commission?.toLocaleString()} ر.س</TableCell>
                    <TableCell className="text-red-600 dark:text-red-400 tabular-nums">{p.deductions?.toLocaleString()} ر.س</TableCell>
                    <TableCell className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{p.netSalary?.toLocaleString()} ر.س</TableCell>
                    <TableCell>
                      <Badge
                        variant={p.status === 'PAID' ? 'default' : 'secondary'}
                        className={
                          p.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                        }
                      >
                        {p.status === 'PAID' ? 'مدفوع' : 'معلق'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {p.status !== 'PAID' && (
                        <Button
                          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-8 px-3 shadow-sm"
                          size="sm"
                          onClick={() => payMutation.mutate(p.id)}
                          disabled={payMutation.isPending}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          دفع
                        </Button>
                      )}
                      {p.status === 'PAID' && (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          تم الدفع
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
              {/* Total Row */}
              <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-900/20 dark:via-teal-900/20 dark:to-emerald-900/20 border-t-2 border-emerald-200 dark:border-emerald-800">
                <TableCell className="font-bold text-emerald-700 dark:text-emerald-400">الإجمالي</TableCell>
                <TableCell className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{totals.baseSalary.toLocaleString()} ر.س</TableCell>
                <TableCell className="font-bold tabular-nums text-green-600 dark:text-green-400">{totals.commission.toLocaleString()} ر.س</TableCell>
                <TableCell className="font-bold tabular-nums text-red-600 dark:text-red-400">{totals.deductions.toLocaleString()} ر.س</TableCell>
                <TableCell className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{totals.netSalary.toLocaleString()} ر.س</TableCell>
                <TableCell colSpan={2}></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      )}

      {/* Generate Payroll Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-600" />
              إنشاء كشف رواتب
            </DialogTitle>
            <DialogDescription className="sr-only">إنشاء كشف رواتب جديد للموظفين</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Summary Preview */}
            <div className="bg-gradient-to-l from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-4 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center gap-2 mb-3">
                <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-medium text-emerald-700 dark:text-emerald-400">ملخص الكشف</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">الشهر</span>
                  <span className="font-medium">{months.find(m => m.value === month)?.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">السنة</span>
                  <span className="font-medium">{year}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">العيادة</span>
                  <span className="font-medium">العيادة الحالية</span>
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              سيتم إنشاء كشف رواتب لجميع الموظفين النشطين في العيادة لشهر {months.find(m => m.value === month)?.label} {year}
            </p>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                onClick={() => createMutation.mutate({ month, year })}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <>
                    <Timer className="w-4 h-4 animate-spin" />
                    جاري الإنشاء...
                  </>
                ) : (
                  <>
                    <Receipt className="w-4 h-4" />
                    إنشاء
                  </>
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
