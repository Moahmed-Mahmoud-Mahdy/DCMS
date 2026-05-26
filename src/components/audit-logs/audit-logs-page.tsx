'use client'

import { useState, useMemo } from 'react'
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
import {
  ScrollText,
  Search,
  Activity,
  Users,
  Layers,
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  LogIn,
  LogOut,
  ChevronRight,
  ChevronLeft,
  FileText,
} from 'lucide-react'

// ── Stat Card ────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, colorClass, gradient }: {
  icon: React.ElementType; label: string; value: string | number; colorClass: string; gradient: string
}) {
  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center bg-gradient-to-br ${gradient} text-white`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold leading-none">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Deterministic avatar color ───────────────────────────────────────
function getAvatarColor(name: string): string {
  const colors = [
    'from-emerald-400 to-emerald-600',
    'from-teal-400 to-teal-600',
    'from-green-400 to-green-600',
    'from-cyan-400 to-cyan-600',
    'from-sky-400 to-sky-600',
    'from-violet-400 to-violet-600',
    'from-rose-400 to-rose-600',
    'from-amber-400 to-amber-600',
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

// ── Parse details for display ────────────────────────────────────────
function formatDetails(action: string, details: string | null | undefined): string {
  if (!details) return '-'
  
  // Try to parse as JSON
  try {
    const parsed = JSON.parse(details)
    if (typeof parsed === 'object' && parsed !== null) {
      const name = parsed.name || parsed.title || parsed.message || parsed.email || ''
      
      switch (action) {
        case 'CREATE':
          return name ? `إنشاء: ${name}` : 'إنشاء سجل جديد'
        case 'UPDATE':
          return name ? `تحديث: ${name}` : 'تحديث سجل'
        case 'DELETE':
          return name ? `حذف: ${name}` : 'حذف سجل'
        case 'LOGIN':
          return name ? `تسجيل دخول: ${name}` : 'تسجيل دخول'
        case 'LOGOUT':
          return name ? `تسجيل خروج: ${name}` : 'تسجيل خروج'
        default:
          return name || JSON.stringify(parsed).slice(0, 60)
      }
    }
    return String(parsed).slice(0, 80)
  } catch {
    // Not JSON — truncate raw text
    return details.length > 80 ? details.slice(0, 80) + '...' : details
  }
}

// ── Action icon map ──────────────────────────────────────────────────
const actionIconMap: Record<string, React.ElementType> = {
  CREATE: Plus,
  UPDATE: Pencil,
  DELETE: Trash2,
  LOGIN: LogIn,
  LOGOUT: LogOut,
}

const actionConfig: Record<string, { label: string; className: string; iconClass: string }> = {
  CREATE: { label: 'إنشاء', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', iconClass: 'text-emerald-600 dark:text-emerald-400' },
  UPDATE: { label: 'تحديث', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300', iconClass: 'text-blue-600 dark:text-blue-400' },
  DELETE: { label: 'حذف', className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300', iconClass: 'text-red-600 dark:text-red-400' },
  LOGIN: { label: 'تسجيل دخول', className: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300', iconClass: 'text-teal-600 dark:text-teal-400' },
  LOGOUT: { label: 'تسجيل خروج', className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', iconClass: 'text-gray-600 dark:text-gray-400' },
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
  roles: 'الأدوار',
  settings: 'الإعدادات',
}

// ── Main Component ───────────────────────────────────────────────────
export function AuditLogsPage() {
  const { token } = useAuthStore()
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [moduleFilter, setModuleFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 20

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

  // ── Computed stats ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    const all = logs || []
    const total = all.length
    
    // Today's activity
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayActivity = all.filter((log: any) => new Date(log.createdAt) >= today).length
    
    // Unique users
    const uniqueUsers = new Set(all.map((log: any) => log.user?.name).filter(Boolean)).size
    
    // Most active module
    const moduleCount: Record<string, number> = {}
    for (const log of all) {
      const mod = log.module || 'unknown'
      moduleCount[mod] = (moduleCount[mod] || 0) + 1
    }
    const mostActiveModule = Object.entries(moduleCount).sort((a, b) => b[1] - a[1])[0]
    
    return {
      total,
      todayActivity,
      uniqueUsers,
      mostActiveModule: mostActiveModule ? moduleLabels[mostActiveModule[0]] || mostActiveModule[0] : '-',
    }
  }, [logs])

  // ── Filtered logs ──────────────────────────────────────────────────
  const filteredLogs = useMemo(() => {
    let result = (logs || []).filter((log: any) =>
      !search || log.user?.name?.includes(search) || log.action?.includes(search)
    )
    
    // Apply date filters
    if (dateFrom) {
      const from = new Date(dateFrom)
      from.setHours(0, 0, 0, 0)
      result = result.filter((log: any) => new Date(log.createdAt) >= from)
    }
    if (dateTo) {
      const to = new Date(dateTo)
      to.setHours(23, 59, 59, 999)
      result = result.filter((log: any) => new Date(log.createdAt) <= to)
    }
    
    return result
  }, [logs, search, dateFrom, dateTo])

  // ── Pagination ─────────────────────────────────────────────────────
  const totalPages = Math.ceil(filteredLogs.length / pageSize)
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  // Reset page when filters change
  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2">
        <ScrollText className="w-6 h-6 text-emerald-600" />
        <h2 className="text-2xl font-bold">سجل النشاطات</h2>
      </div>

      {/* ── Summary Statistics ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          icon={FileText}
          label="إجمالي السجلات"
          value={stats.total}
          colorClass="bg-emerald-100 text-emerald-700"
          gradient="from-emerald-500 to-emerald-700"
        />
        <StatCard
          icon={Activity}
          label="نشاط اليوم"
          value={stats.todayActivity}
          colorClass="bg-teal-100 text-teal-700"
          gradient="from-teal-500 to-teal-700"
        />
        <StatCard
          icon={Users}
          label="مستخدمون نشطون"
          value={stats.uniqueUsers}
          colorClass="bg-green-100 text-green-700"
          gradient="from-green-500 to-green-700"
        />
        <StatCard
          icon={Layers}
          label="الوحدة الأنشط"
          value={stats.mostActiveModule}
          colorClass="bg-amber-100 text-amber-700"
          gradient="from-amber-500 to-amber-700"
        />
      </div>

      {/* ── Filters ────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو الإجراء..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }}
            className="pr-9 max-w-xs"
          />
        </div>
        <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setCurrentPage(1) }}>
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
        <Select value={moduleFilter} onValueChange={(v) => { setModuleFilter(v); setCurrentPage(1) }}>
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

        {/* Date Filters */}
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-muted-foreground" />
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1) }}
            className="w-36"
            dir="ltr"
            placeholder="من تاريخ"
          />
          <span className="text-muted-foreground text-sm">إلى</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1) }}
            className="w-36"
            dir="ltr"
            placeholder="إلى تاريخ"
          />
          {(dateFrom || dateTo) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setDateFrom(''); setDateTo(''); setCurrentPage(1) }}
              className="text-xs text-muted-foreground"
            >
              مسح التواريخ
            </Button>
          )}
        </div>
      </div>

      {/* ── Content ────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : filteredLogs.length === 0 ? (
        /* ── Better Empty State ─────────────────────────────────────── */
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/20 flex items-center justify-center mx-auto mb-4">
              <ScrollText className="w-10 h-10 text-emerald-500 dark:text-emerald-400" />
            </div>
            <p className="text-lg font-medium text-muted-foreground">لا توجد سجلات</p>
            <p className="text-sm text-muted-foreground/70 mt-1 max-w-sm mx-auto">
              {search || dateFrom || dateTo || actionFilter !== 'all' || moduleFilter !== 'all'
                ? 'لا توجد سجلات تطابق معايير البحث الحالية'
                : 'ستظهر سجلات النشاطات هنا عند استخدام النظام، مثل تسجيل الدخول وإضافة البيانات'}
            </p>
            {(search || dateFrom || dateTo || actionFilter !== 'all' || moduleFilter !== 'all') && (
              <Button
                variant="outline"
                className="mt-4 gap-2"
                onClick={() => { setSearch(''); setDateFrom(''); setDateTo(''); setActionFilter('all'); setModuleFilter('all'); setCurrentPage(1) }}
              >
                <ScrollText className="w-4 h-4" />
                مسح جميع الفلاتر
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/40 dark:via-teal-950/40 dark:to-emerald-950/40">
                  <TableHead className="font-semibold">المستخدم</TableHead>
                  <TableHead className="font-semibold">الإجراء</TableHead>
                  <TableHead className="font-semibold">الوحدة</TableHead>
                  <TableHead className="font-semibold">التفاصيل</TableHead>
                  <TableHead className="font-semibold">التاريخ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedLogs.map((log: any, index: number) => {
                  const action = actionConfig[log.action] || { label: log.action, className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', iconClass: 'text-gray-600 dark:text-gray-400' }
                  const ActionIcon = actionIconMap[log.action] || Activity
                  const userName = log.user?.name || '-'
                  const avatarGradient = getAvatarColor(userName)
                  
                  return (
                    <TableRow
                      key={log.id}
                      className={`
                        transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20
                        ${index % 2 === 1 ? 'bg-muted/30' : ''}
                      `}
                    >
                      {/* User with avatar */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                            {userName !== '-' ? userName.charAt(0) : '?'}
                          </div>
                          <span className="font-medium text-sm">{userName}</span>
                        </div>
                      </TableCell>

                      {/* Action with icon */}
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <ActionIcon className={`w-3.5 h-3.5 ${action.iconClass}`} />
                          <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${action.className}`}>
                            {action.label}
                          </span>
                        </div>
                      </TableCell>

                      {/* Module */}
                      <TableCell>
                        <span className="text-sm">{moduleLabels[log.module] || log.module}</span>
                      </TableCell>

                      {/* Formatted Details */}
                      <TableCell className="max-w-xs">
                        <span className="text-sm text-muted-foreground leading-relaxed">
                          {formatDetails(log.action, log.details)}
                        </span>
                      </TableCell>

                      {/* Date */}
                      <TableCell>
                        <span className="text-sm text-muted-foreground whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('ar', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {/* ── Pagination ───────────────────────────────────────────── */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                عرض {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, filteredLogs.length)} من {filteredLogs.length} سجل
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                
                {(() => {
                  const pages: number[] = []
                  const maxVisible = 5
                  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
                  const end = Math.min(totalPages, start + maxVisible - 1)
                  start = Math.max(1, end - maxVisible + 1)
                  
                  for (let i = start; i <= end; i++) {
                    pages.push(i)
                  }
                  
                  if (start > 1) {
                    pages.unshift(1)
                    if (start > 2) pages.splice(1, 0, -1) // ellipsis
                  }
                  if (end < totalPages) {
                    if (end < totalPages - 1) pages.push(-1) // ellipsis
                    pages.push(totalPages)
                  }
                  
                  return pages.map((p, i) =>
                    p === -1 ? (
                      <span key={`e${i}`} className="px-1 text-muted-foreground">...</span>
                    ) : (
                      <Button
                        key={p}
                        variant={p === currentPage ? 'default' : 'outline'}
                        size="icon"
                        className={`h-8 w-8 ${p === currentPage ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                        onClick={() => handlePageChange(p)}
                      >
                        {p}
                      </Button>
                    )
                  )
                })()}
                
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
