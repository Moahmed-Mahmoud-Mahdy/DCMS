'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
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
import { ScrollText, Search } from 'lucide-react'

export function AuditLogsPage() {
  const { token } = useAuthStore()
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [moduleFilter, setModuleFilter] = useState<string>('all')
  const [search, setSearch] = useState('')

  const { data: logs, isLoading } = useQuery({
    queryKey: ['audit-logs', actionFilter, moduleFilter],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (actionFilter !== 'all') params.set('action', actionFilter)
      if (moduleFilter !== 'all') params.set('module', moduleFilter)
      const res = await fetch(`/api/audit-logs?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
  })

  const actionLabels: Record<string, { label: string; className: string }> = {
    CREATE: { label: 'إنشاء', className: 'bg-green-100 text-green-700' },
    UPDATE: { label: 'تحديث', className: 'bg-blue-100 text-blue-700' },
    DELETE: { label: 'حذف', className: 'bg-red-100 text-red-700' },
    LOGIN: { label: 'تسجيل دخول', className: 'bg-emerald-100 text-emerald-700' },
    LOGOUT: { label: 'تسجيل خروج', className: 'bg-gray-100 text-gray-700' },
  }

  const moduleLabels: Record<string, string> = {
    patients: 'المرضى',
    appointments: 'المواعيد',
    finance: 'المالية',
    inventory: 'المخزون',
    employees: 'الموظفين',
    clinics: 'العيادات',
    services: 'الخدمات',
    auth: 'المصادقة',
  }

  const filteredLogs = (logs || []).filter((log: any) =>
    !search || log.user?.name?.includes(search) || log.action?.includes(search)
  )

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">سجل النشاطات</h2>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="بحث..." value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9 max-w-xs" />
        </div>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="الإجراء" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="CREATE">إنشاء</SelectItem>
            <SelectItem value="UPDATE">تحديث</SelectItem>
            <SelectItem value="DELETE">حذف</SelectItem>
            <SelectItem value="LOGIN">تسجيل دخول</SelectItem>
            <SelectItem value="LOGOUT">تسجيل خروج</SelectItem>
          </SelectContent>
        </Select>
        <Select value={moduleFilter} onValueChange={setModuleFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="الوحدة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="patients">المرضى</SelectItem>
            <SelectItem value="appointments">المواعيد</SelectItem>
            <SelectItem value="finance">المالية</SelectItem>
            <SelectItem value="inventory">المخزون</SelectItem>
            <SelectItem value="employees">الموظفين</SelectItem>
            <SelectItem value="clinics">العيادات</SelectItem>
            <SelectItem value="auth">المصادقة</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : filteredLogs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <ScrollText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد سجلات</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المستخدم</TableHead>
                <TableHead>الإجراء</TableHead>
                <TableHead>الوحدة</TableHead>
                <TableHead>التفاصيل</TableHead>
                <TableHead>التاريخ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log: any) => {
                const action = actionLabels[log.action] || { label: log.action, className: 'bg-gray-100 text-gray-700' }
                return (
                  <TableRow key={log.id}>
                    <TableCell className="font-medium">{log.user?.name || '-'}</TableCell>
                    <TableCell>
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${action.className}`}>
                        {action.label}
                      </span>
                    </TableCell>
                    <TableCell>{moduleLabels[log.module] || log.module}</TableCell>
                    <TableCell className="max-w-xs truncate">{log.details || '-'}</TableCell>
                    <TableCell>{new Date(log.createdAt).toLocaleString('ar')}</TableCell>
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
