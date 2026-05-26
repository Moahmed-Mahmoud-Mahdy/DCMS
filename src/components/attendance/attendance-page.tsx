'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Clock, LogIn, LogOut, User } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function AttendancePage() {
  const { token, currentClinicId, user } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: attendance, isLoading } = useQuery({
    queryKey: ['attendance', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/attendance?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const checkInMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ clinicId: currentClinicId, action: 'checkIn' }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      toast({ title: 'تم تسجيل الحضور' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const checkOutMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ clinicId: currentClinicId, action: 'checkOut' }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      toast({ title: 'تم تسجيل الانصراف' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const statusLabels: Record<string, { label: string; className: string }> = {
    PRESENT: { label: 'حاضر', className: 'bg-green-100 text-green-700' },
    ABSENT: { label: 'غائب', className: 'bg-red-100 text-red-700' },
    LATE: { label: 'متأخر', className: 'bg-yellow-100 text-yellow-700' },
    HALF_DAY: { label: 'نصف يوم', className: 'bg-blue-100 text-blue-700' },
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">الحضور</h2>
        <div className="flex items-center gap-3">
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 gap-2"
            onClick={() => checkInMutation.mutate()}
            disabled={checkInMutation.isPending}
          >
            <LogIn className="w-4 h-4" />
            تسجيل حضور
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => checkOutMutation.mutate()}
            disabled={checkOutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
            تسجيل انصراف
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : !attendance || attendance.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد سجلات حضور</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الموظف</TableHead>
                <TableHead>التاريخ</TableHead>
                <TableHead>الحضور</TableHead>
                <TableHead>الانصراف</TableHead>
                <TableHead>الحالة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendance.map((record: any) => {
                const status = statusLabels[record.status] || statusLabels.PRESENT
                return (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">
                      {record.employee?.user?.name || record.employee?.name || '-'}
                    </TableCell>
                    <TableCell>{record.date ? new Date(record.date).toLocaleDateString('ar') : '-'}</TableCell>
                    <TableCell dir="ltr" className="text-right">
                      {record.checkIn ? new Date(record.checkIn).toLocaleTimeString('ar') : '-'}
                    </TableCell>
                    <TableCell dir="ltr" className="text-right">
                      {record.checkOut ? new Date(record.checkOut).toLocaleTimeString('ar') : '-'}
                    </TableCell>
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
      )}
    </div>
  )
}
