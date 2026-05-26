'use client'

import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/language-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Clock,
  LogIn,
  LogOut,
  User,
  Users,
  UserCheck,
  UserX,
  Timer,
  CalendarDays,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function AttendancePage() {
  const { token, currentClinicId, user } = useAuthStore()
  const { t } = useLanguageStore()
  const queryClient = useQueryClient()
  const [filterDate, setFilterDate] = useState(() => new Date().toISOString().split('T')[0])
  const [currentTime, setCurrentTime] = useState(new Date())

  // Live clock
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  const { data: attendance, isLoading } = useQuery({
    queryKey: ['attendance', currentClinicId, filterDate],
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
      toast({ title: 'تم تسجيل الحضور بنجاح' })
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
      toast({ title: 'تم تسجيل الانصراف بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const statusLabels: Record<string, { label: string; className: string; dotColor: string }> = {
    PRESENT: { label: 'حاضر', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', dotColor: 'bg-emerald-500' },
    ABSENT: { label: 'غائب', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', dotColor: 'bg-red-500' },
    LATE: { label: 'متأخر', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', dotColor: 'bg-amber-500' },
    HALF_DAY: { label: 'نصف يوم', className: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400', dotColor: 'bg-sky-500' },
  }

  // Computed stats
  const stats = useMemo(() => {
    if (!attendance || attendance.length === 0) {
      return { total: 0, present: 0, late: 0, absent: 0 }
    }
    return {
      total: attendance.length,
      present: attendance.filter((r: any) => r.status === 'PRESENT').length,
      late: attendance.filter((r: any) => r.status === 'LATE').length,
      absent: attendance.filter((r: any) => r.status === 'ABSENT').length,
    }
  }, [attendance])

  // Calculate working hours
  const calcWorkingHours = (checkIn: string | null, checkOut: string | null): string => {
    if (!checkIn) return '-'
    const start = new Date(checkIn)
    const end = checkOut ? new Date(checkOut) : new Date()
    const diffMs = end.getTime() - start.getTime()
    const hours = Math.floor(diffMs / (1000 * 60 * 60))
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
    return `${hours} س ${minutes} د`
  }

  // Avatar color determinism
  const getAvatarColor = (name: string) => {
    const colors = [
      'from-emerald-400 to-emerald-600',
      'from-teal-400 to-teal-600',
      'from-cyan-400 to-cyan-600',
      'from-green-400 to-green-600',
      'from-lime-400 to-lime-600',
      'from-amber-400 to-amber-600',
    ]
    let hash = 0
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return colors[Math.abs(hash) % colors.length]
  }

  return (
    <div className="space-y-6">
      {/* Header with Live Clock */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{t('pages.attendance')}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            تتبع حضور وانصراف الموظفين
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* Live Clock */}
          <div className="flex items-center gap-2 bg-gradient-to-l from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 px-4 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800">
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
            <span className="text-sm font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums" dir="ltr">
              {currentTime.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
          {/* Date Filter */}
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-muted-foreground" />
            <Input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-40 h-9 text-sm"
              dir="ltr"
            />
          </div>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-sm text-white/80">{t('attendance.totalAttendance')}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold">{stats.present}</p>
              <p className="text-sm text-white/80">{t('attendance.present')}</p>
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
              <p className="text-2xl font-bold">{stats.late}</p>
              <p className="text-sm text-white/80">{t('attendance.late')}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-red-500 to-red-600 p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <UserX className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold">{stats.absent}</p>
              <p className="text-sm text-white/80">{t('attendance.absent')}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Check-in / Check-out Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <Button
          className="bg-gradient-to-l from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 gap-2 h-12 text-base font-semibold shadow-lg shadow-emerald-200 dark:shadow-emerald-900/30 flex-1 sm:flex-none sm:px-8"
          onClick={() => checkInMutation.mutate()}
          disabled={checkInMutation.isPending}
        >
          <LogIn className="w-5 h-5" />
          {checkInMutation.isPending ? '...' : t('attendance.checkIn')}
        </Button>
        <Button
          className="bg-gradient-to-l from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 gap-2 h-12 text-base font-semibold shadow-lg shadow-red-200 dark:shadow-red-900/30 text-white flex-1 sm:flex-none sm:px-8"
          onClick={() => checkOutMutation.mutate()}
          disabled={checkOutMutation.isPending}
        >
          <LogOut className="w-5 h-5" />
          {checkOutMutation.isPending ? '...' : t('attendance.checkOut')}
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
      ) : !attendance || attendance.length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto mb-4">
              <Clock className="w-10 h-10 text-emerald-300 dark:text-emerald-600" />
            </div>
            <p className="text-lg font-medium text-muted-foreground mb-2">لا توجد سجلات حضور</p>
            <p className="text-sm text-muted-foreground/70">لم يتم تسجيل أي حضور لهذا اليوم بعد</p>
            <Button
              className="mt-4 bg-emerald-600 hover:bg-emerald-700"
              onClick={() => checkInMutation.mutate()}
              disabled={checkInMutation.isPending}
            >
              <LogIn className="w-4 h-4 ml-1" />
              تسجيل حضور الآن
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-white dark:bg-gray-900/50 overflow-hidden shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-900/20 dark:via-teal-900/20 dark:to-emerald-900/20 hover:from-emerald-50 hover:via-teal-50 hover:to-emerald-50 dark:hover:from-emerald-900/20 dark:hover:via-teal-900/20 dark:hover:to-emerald-900/20">
                <TableHead className="font-semibold">الموظف</TableHead>
                <TableHead className="font-semibold">التاريخ</TableHead>
                <TableHead className="font-semibold">الحضور</TableHead>
                <TableHead className="font-semibold">الانصراف</TableHead>
                <TableHead className="font-semibold">{t('attendance.workingHours')}</TableHead>
                <TableHead className="font-semibold">الحالة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendance.map((record: any, index: number) => {
                const status = statusLabels[record.status] || statusLabels.PRESENT
                const empName = record.employee?.user?.name || record.employee?.name || '-'
                const firstLetter = empName !== '-' ? empName.charAt(0) : '؟'
                const avatarGradient = getAvatarColor(empName)
                return (
                  <TableRow
                    key={record.id}
                    className={`
                      transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10
                      ${index % 2 === 1 ? 'bg-muted/30 dark:bg-muted/10' : ''}
                      ${record.status === 'ABSENT' ? 'bg-red-50/30 dark:bg-red-900/10' : ''}
                      ${record.status === 'LATE' ? 'bg-amber-50/30 dark:bg-amber-900/10' : ''}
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
                    <TableCell className="text-muted-foreground">
                      {record.date ? new Date(record.date).toLocaleDateString('ar', { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
                    </TableCell>
                    <TableCell dir="ltr" className="text-right font-mono text-sm">
                      {record.checkIn ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {new Date(record.checkIn).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell dir="ltr" className="text-right font-mono text-sm">
                      {record.checkOut ? (
                        <span className="text-red-600 dark:text-red-400">
                          {new Date(record.checkOut).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Timer className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-sm tabular-nums">{calcWorkingHours(record.checkIn, record.checkOut)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${status.className}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor}`} />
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
