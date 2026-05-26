'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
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
import { DollarSign, Plus, CheckCircle2 } from 'lucide-react'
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
      toast({ title: 'تم إنشاء كشف الرواتب' })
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
      toast({ title: 'تم تسجيل الدفع' })
    },
  })

  const months = [
    { value: 1, label: 'يناير' }, { value: 2, label: 'فبراير' }, { value: 3, label: 'مارس' },
    { value: 4, label: 'أبريل' }, { value: 5, label: 'مايو' }, { value: 6, label: 'يونيو' },
    { value: 7, label: 'يوليو' }, { value: 8, label: 'أغسطس' }, { value: 9, label: 'سبتمبر' },
    { value: 10, label: 'أكتوبر' }, { value: 11, label: 'نوفمبر' }, { value: 12, label: 'ديسمبر' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">الرواتب</h2>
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

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : !payrolls || payrolls.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <DollarSign className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد كشوف رواتب</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الموظف</TableHead>
                <TableHead>الراتب الأساسي</TableHead>
                <TableHead>العمولة</TableHead>
                <TableHead>الخصومات</TableHead>
                <TableHead>صافي الراتب</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payrolls.map((p: any) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {p.employee?.user?.name || p.employee?.name || '-'}
                  </TableCell>
                  <TableCell>{p.baseSalary?.toLocaleString()} ر.س</TableCell>
                  <TableCell className="text-green-600">{p.commission?.toLocaleString()} ر.س</TableCell>
                  <TableCell className="text-red-600">{p.deductions?.toLocaleString()} ر.س</TableCell>
                  <TableCell className="font-bold">{p.netSalary?.toLocaleString()} ر.س</TableCell>
                  <TableCell>
                    <Badge variant={p.status === 'PAID' ? 'default' : 'secondary'} className={p.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                      {p.status === 'PAID' ? 'مدفوع' : 'معلق'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {p.status !== 'PAID' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => payMutation.mutate(p.id)}
                        className="text-green-600"
                      >
                        <CheckCircle2 className="w-4 h-4 ml-1" />
                        دفع
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Generate Payroll Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>إنشاء كشف رواتب</DialogTitle>
            <DialogDescription className="sr-only">إنشاء كشف رواتب جديد للموظفين</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              سيتم إنشاء كشف رواتب لجميع الموظفين النشطين في العيادة لشهر {months.find(m => m.value === month)?.label} {year}
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => createMutation.mutate({ month, year })}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? 'جاري الإنشاء...' : 'إنشاء'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
