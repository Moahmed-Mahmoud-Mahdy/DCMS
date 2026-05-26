'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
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
  Scale,
  BarChart3,
  Building2,
  Lock,
  Printer,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { toast } from '@/hooks/use-toast'
import { ExportButton } from '@/components/ui/export-button'

export function FinancePage() {
  const { token, currentClinicId } = useAuthStore()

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

  const revenue = summary?.revenueToday || 0
  const expenses = summary?.expensesToday || 0
  const net = revenue - expenses

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">المالية</h2>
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
      {/* Summary Cards with gradients */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="overflow-hidden border-0 shadow-sm hover:scale-[1.02] transition-transform duration-200">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-0.5 text-green-200 text-xs">
                  <ArrowUpRight className="w-3 h-3" />
                  <span>↑ إيرادات</span>
                </div>
              </div>
              <p className="text-3xl font-bold">{revenue.toLocaleString()} ر.س</p>
              <p className="text-sm text-white/80 mt-1">إيرادات اليوم</p>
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
              <p className="text-3xl font-bold">{expenses.toLocaleString()} ر.س</p>
              <p className="text-sm text-white/80 mt-1">مصروفات اليوم</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-0 shadow-sm hover:scale-[1.02] transition-transform duration-200">
          <CardContent className="p-0">
            <div className={`bg-gradient-to-br ${net >= 0 ? 'from-emerald-500 to-teal-600' : 'from-orange-500 to-red-500'} p-6 text-white`}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <Scale className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-0.5 text-white/70 text-xs">
                  {net >= 0 ? <><ArrowUpRight className="w-3 h-3" /><span>↑ صافي</span></> : <><ArrowDownRight className="w-3 h-3" /><span>↓ صافي</span></>}
                </div>
              </div>
              <p className="text-3xl font-bold">{net.toLocaleString()} ر.س</p>
              <p className="text-sm text-white/80 mt-1">صافي اليوم</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue vs Expenses Chart */}
      {revenueData && revenueData.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              الإيرادات مقابل المصروفات
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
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

function PaymentsTab() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)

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
                <TableRow>
                  <TableHead>المريض</TableHead>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>المدفوع</TableHead>
                  <TableHead>المتبقي</TableHead>
                  <TableHead>الطريقة</TableHead>
                  <TableHead>الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(payments || []).map((p: any) => {
                  const status = statusLabels[p.status] || statusLabels.PENDING
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.patient?.name || '-'}</TableCell>
                      <TableCell>{p.amount?.toLocaleString()} ر.س</TableCell>
                      <TableCell className="text-green-600 dark:text-green-400">{p.paid?.toLocaleString()} ر.س</TableCell>
                      <TableCell className="text-red-600 dark:text-red-400">{p.remaining?.toLocaleString()} ر.س</TableCell>
                      <TableCell>{p.method === 'cash' ? 'نقدي' : p.method === 'card' ? 'بطاقة' : 'تحويل'}</TableCell>
                      <TableCell>
                        <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${status.className}`}>
                          {status.label}
                        </span>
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
    </>
  )
}

function PaymentFormDialog({ open, onOpenChange, onSubmit, isPending }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSubmit: (d: any) => void; isPending: boolean
}) {
  const { token, currentClinicId } = useAuthStore()
  const [form, setForm] = useState({ patientId: '', amount: 0, paid: 0, method: 'cash', notes: '' })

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({ ...form, remaining: form.amount - form.paid })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>إضافة دفعة</DialogTitle>
          <DialogDescription className="sr-only">نموذج إضافة دفعة جديدة</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>المريض</Label>
            <Select value={form.patientId} onValueChange={(v) => setForm({ ...form, patientId: v })}>
              <SelectTrigger><SelectValue placeholder="اختر المريض" /></SelectTrigger>
              <SelectContent>
                {(patients || []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>المبلغ</Label>
              <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>المدفوع</Label>
              <Input type="number" value={form.paid} onChange={(e) => setForm({ ...form, paid: parseFloat(e.target.value) || 0 })} dir="ltr" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>طريقة الدفع</Label>
            <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">نقدي</SelectItem>
                <SelectItem value="card">بطاقة</SelectItem>
                <SelectItem value="transfer">تحويل</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ExpensesTab() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)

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
      setShowForm(false)
      toast({ title: 'تم إضافة المصروف بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const categoryLabels: Record<string, string> = {
    supplies: 'مستلزمات',
    salary: 'رواتب',
    rent: 'إيجار',
    utilities: 'خدمات',
    other: 'أخرى',
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">المصروفات</h3>
        <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 ml-1" />
          إضافة مصروف
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : !expenses || expenses.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="py-12 text-center text-muted-foreground">
            <Receipt className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>لا توجد مصروفات</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>الفئة</TableHead>
                  <TableHead>الوصف</TableHead>
                  <TableHead>التاريخ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(expenses || []).map((e: any) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium text-red-600 dark:text-red-400">{e.amount?.toLocaleString()} ر.س</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{categoryLabels[e.category] || e.category}</Badge>
                    </TableCell>
                    <TableCell>{e.description || '-'}</TableCell>
                    <TableCell>{e.date ? new Date(e.date).toLocaleDateString('ar') : '-'}</TableCell>
                  </TableRow>
                ))}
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

function ExpenseFormDialog({ open, onOpenChange, onSubmit, isPending }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSubmit: (d: any) => void; isPending: boolean
}) {
  const [form, setForm] = useState({ amount: 0, category: 'supplies', description: '', date: new Date().toISOString().split('T')[0] })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>إضافة مصروف</DialogTitle>
          <DialogDescription className="sr-only">نموذج إضافة مصروف جديد</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>المبلغ *</Label>
              <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} dir="ltr" required />
            </div>
            <div className="space-y-2">
              <Label>الفئة</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="supplies">مستلزمات</SelectItem>
                  <SelectItem value="salary">رواتب</SelectItem>
                  <SelectItem value="rent">إيجار</SelectItem>
                  <SelectItem value="utilities">خدمات</SelectItem>
                  <SelectItem value="other">أخرى</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>الوصف</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <div className="space-y-2">
            <Label>التاريخ</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} dir="ltr" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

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
                <TableRow>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>رصيد الافتتاح</TableHead>
                  <TableHead>الإيرادات</TableHead>
                  <TableHead>المصروفات</TableHead>
                  <TableHead>رصيد الإقفال</TableHead>
                  <TableHead>الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(cashboxes || []).map((c: any) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.date ? new Date(c.date).toLocaleDateString('ar') : '-'}</TableCell>
                    <TableCell>{c.openingBalance?.toLocaleString()} ر.س</TableCell>
                    <TableCell className="text-green-600 dark:text-green-400">{c.totalIncome?.toLocaleString()} ر.س</TableCell>
                    <TableCell className="text-red-600 dark:text-red-400">{c.totalExpense?.toLocaleString()} ر.س</TableCell>
                    <TableCell>{c.closingBalance?.toLocaleString() || '-'} ر.س</TableCell>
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
                <span className="font-semibold">{todayOpening.toLocaleString()} ر.س</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">إجمالي الإيرادات</span>
                <span className="font-semibold text-green-600 dark:text-green-400">+{todayIncome.toLocaleString()} ر.س</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">إجمالي المصروفات</span>
                <span className="font-semibold text-red-600 dark:text-red-400">-{todayExpenses.toLocaleString()} ر.س</span>
              </div>
              <div className="border-t pt-3 flex items-center justify-between">
                <span className="font-medium">رصيد الإقفال</span>
                <span className="text-lg font-bold">{todayClosing.toLocaleString()} ر.س</span>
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
