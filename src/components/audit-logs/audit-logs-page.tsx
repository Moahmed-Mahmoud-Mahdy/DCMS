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
  LayoutList,
  GitBranch,
  Download,
  Flame,
  Clock,
} from 'lucide-react'
import { ExportButton } from '@/components/ui/export-button'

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

const actionConfig: Record<string, { label: string; className: string; iconClass: string; dotColor: string }> = {
  CREATE: { label: 'إنشاء', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', iconClass: 'text-emerald-600 dark:text-emerald-400', dotColor: 'bg-emerald-500' },
  UPDATE: { label: 'تحديث', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300', iconClass: 'text-blue-600 dark:text-blue-400', dotColor: 'bg-blue-500' },
  DELETE: { label: 'حذف', className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300', iconClass: 'text-red-600 dark:text-red-400', dotColor: 'bg-red-500' },
  LOGIN: { label: 'تسجيل دخول', className: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300', iconClass: 'text-teal-600 dark:text-teal-400', dotColor: 'bg-teal-500' },
  LOGOUT: { label: 'تسجيل خروج', className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', iconClass: 'text-gray-600 dark:text-gray-400', dotColor: 'bg-gray-400' },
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

// ── Activity Heatmap Component ───────────────────────────────────────
function ActivityHeatmap({ logs }: { logs: any[] }) {
  const heatmapData = useMemo(() => {
    const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // Build a map of date -> count for last 12 weeks (84 days)
    const countMap = new Map<string, number>()
    
    // Initialize all days with 0
    for (let i = 0; i < 84; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const key = d.toISOString().split('T')[0]
      countMap.set(key, 0)
    }
    
    // Count activities per day
    for (const log of logs) {
      const logDate = new Date(log.createdAt)
      logDate.setHours(0, 0, 0, 0)
      const key = logDate.toISOString().split('T')[0]
      if (countMap.has(key)) {
        countMap.set(key, (countMap.get(key) || 0) + 1)
      }
    }
    
    // Build 7 rows (days of week) × 12 columns (weeks)
    const weeks: { date: string; count: number }[][] = []
    
    // Find the Saturday of 12 weeks ago
    const startDate = new Date(today)
    startDate.setDate(startDate.getDate() - 83)
    // Adjust to the nearest Saturday (or the start date's day)
    const startDay = startDate.getDay() // 0=Sun, 6=Sat
    
    // Build grid: 7 rows × 12+ columns
    let currentDate = new Date(startDate)
    const grid: { date: string; count: number }[][] = Array.from({ length: 7 }, () => [])
    
    for (let i = 0; i < 84; i++) {
      const d = new Date(currentDate)
      const key = d.toISOString().split('T')[0]
      const dayOfWeek = d.getDay()
      grid[dayOfWeek].push({ date: key, count: countMap.get(key) || 0 })
      currentDate.setDate(currentDate.getDate() + 1)
    }
    
    return { grid, dayNames }
  }, [logs])
  
  const getColor = (count: number): string => {
    if (count === 0) return 'bg-muted/40 dark:bg-muted/30'
    if (count <= 2) return 'bg-emerald-200 dark:bg-emerald-900/50'
    if (count <= 5) return 'bg-emerald-400 dark:bg-emerald-700'
    return 'bg-emerald-600 dark:bg-emerald-500'
  }
  
  const maxWeeks = Math.max(...heatmapData.grid.map(row => row.length), 1)
  
  return (
    <Card className="shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Flame className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-semibold">خريطة النشاط</h3>
          <span className="text-xs text-muted-foreground mr-auto">آخر ١٢ أسبوعاً</span>
        </div>
        
        <div className="overflow-x-auto">
          <div className="flex gap-1 min-w-fit" dir="ltr">
            {/* Day labels */}
            <div className="flex flex-col gap-1 shrink-0" style={{ width: '28px' }}>
              {heatmapData.dayNames.map((name, i) => (
                <div key={i} className="h-3 flex items-center">
                  <span className="text-[9px] text-muted-foreground leading-none">
                    {i % 2 === 1 ? name.charAt(0) + name.charAt(1) : ''}
                  </span>
                </div>
              ))}
            </div>
            
            {/* Grid */}
            <div className="flex gap-1">
              {Array.from({ length: maxWeeks }).map((_, weekIdx) => (
                <div key={weekIdx} className="flex flex-col gap-1">
                  {Array.from({ length: 7 }).map((_, dayIdx) => {
                    const cell = heatmapData.grid[dayIdx]?.[weekIdx]
                    if (!cell) return <div key={dayIdx} className="w-3 h-3" />
                    return (
                      <div
                        key={dayIdx}
                        className={`w-3 h-3 rounded-[2px] ${getColor(cell.count)} transition-colors cursor-pointer hover:ring-1 hover:ring-emerald-400`}
                        title={`${cell.date}: ${cell.count} نشاط`}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Legend */}
        <div className="flex items-center gap-1.5 mt-3 justify-end" dir="ltr">
          <span className="text-[10px] text-muted-foreground">أقل</span>
          <div className="w-3 h-3 rounded-[2px] bg-muted/40 dark:bg-muted/30" />
          <div className="w-3 h-3 rounded-[2px] bg-emerald-200 dark:bg-emerald-900/50" />
          <div className="w-3 h-3 rounded-[2px] bg-emerald-400 dark:bg-emerald-700" />
          <div className="w-3 h-3 rounded-[2px] bg-emerald-600 dark:bg-emerald-500" />
          <span className="text-[10px] text-muted-foreground">أكثر</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Action Summary Bar Component ─────────────────────────────────────
function ActionSummaryBar({ logs }: { logs: any[] }) {
  const actionCounts = useMemo(() => {
    const counts: Record<string, number> = { CREATE: 0, UPDATE: 0, DELETE: 0, LOGIN: 0, LOGOUT: 0 }
    for (const log of logs) {
      if (counts[log.action] !== undefined) {
        counts[log.action]++
      }
    }
    return counts
  }, [logs])
  
  const total = Object.values(actionCounts).reduce((a, b) => a + b, 0)
  if (total === 0) return null
  
  const segments = [
    { key: 'CREATE', label: 'إنشاء', count: actionCounts.CREATE, color: 'bg-emerald-500', textColor: 'text-emerald-700 dark:text-emerald-400' },
    { key: 'UPDATE', label: 'تحديث', count: actionCounts.UPDATE, color: 'bg-blue-500', textColor: 'text-blue-700 dark:text-blue-400' },
    { key: 'DELETE', label: 'حذف', count: actionCounts.DELETE, color: 'bg-red-500', textColor: 'text-red-700 dark:text-red-400' },
    { key: 'LOGIN', label: 'دخول', count: actionCounts.LOGIN, color: 'bg-teal-500', textColor: 'text-teal-700 dark:text-teal-400' },
    { key: 'LOGOUT', label: 'خروج', count: actionCounts.LOGOUT, color: 'bg-gray-400', textColor: 'text-gray-700 dark:text-gray-400' },
  ]
  
  return (
    <Card className="shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-semibold">توزيع الإجراءات</h3>
        </div>
        
        {/* Segmented bar */}
        <div className="h-6 rounded-full overflow-hidden flex">
          {segments.map(seg => (
            seg.count > 0 && (
              <div
                key={seg.key}
                className={`${seg.color} transition-all duration-500 flex items-center justify-center`}
                style={{ width: `${(seg.count / total) * 100}%` }}
              >
                {((seg.count / total) * 100) > 12 && (
                  <span className="text-[10px] font-medium text-white">{seg.count}</span>
                )}
              </div>
            )
          ))}
        </div>
        
        {/* Labels */}
        <div className="flex flex-wrap items-center gap-3 mt-3">
          {segments.map(seg => (
            <div key={seg.key} className="flex items-center gap-1.5">
              <div className={`w-2.5 h-2.5 rounded-full ${seg.color}`} />
              <span className={`text-xs ${seg.textColor}`}>{seg.label}</span>
              <span className="text-xs text-muted-foreground">({seg.count})</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Timeline View Component ──────────────────────────────────────────
function TimelineView({ logs }: { logs: any[] }) {
  // Group logs by date
  const groupedLogs = useMemo(() => {
    const groups: Record<string, any[]> = {}
    for (const log of logs) {
      const date = new Date(log.createdAt)
      const key = date.toISOString().split('T')[0]
      if (!groups[key]) groups[key] = []
      groups[key].push(log)
    }
    // Sort dates descending
    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, items]) => ({
        date,
        label: new Date(date).toLocaleDateString('ar', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        items: items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      }))
  }, [logs])
  
  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('ar', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  
  return (
    <div className="relative space-y-8">
      {groupedLogs.map((group, gIdx) => (
        <div key={group.date}>
          {/* Date header */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shrink-0">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">{group.label}</h3>
              <p className="text-xs text-muted-foreground">{group.items.length} نشاط</p>
            </div>
          </div>
          
          {/* Timeline items */}
          <div className="relative mr-5">
            {/* Vertical line */}
            <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-emerald-400 via-teal-400 to-emerald-200 dark:from-emerald-600 dark:via-teal-600 dark:to-emerald-800" />
            
            <div className="space-y-4 pr-8">
              {group.items.map((log, idx) => {
                const action = actionConfig[log.action] || { label: log.action, className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', iconClass: 'text-gray-600 dark:text-gray-400', dotColor: 'bg-gray-400' }
                const ActionIcon = actionIconMap[log.action] || Activity
                const userName = log.user?.name || '-'
                const avatarGradient = getAvatarColor(userName)
                
                return (
                  <div key={log.id} className="relative group">
                    {/* Dot on timeline */}
                    <div className={`absolute -right-[33px] top-3 w-3 h-3 rounded-full ${action.dotColor} ring-2 ring-background z-10`} />
                    
                    {/* Card */}
                    <Card className="transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 border-l-0">
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                                {userName !== '-' ? userName.charAt(0) : '?'}
                              </div>
                              <span className="font-medium text-sm truncate">{userName}</span>
                              <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full ${action.className}`}>
                                <ActionIcon className="w-2.5 h-2.5" />
                                {action.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{moduleLabels[log.module] || log.module}</span>
                              <span className="text-muted-foreground/40">•</span>
                              <span className="truncate">{formatDetails(log.action, log.details)}</span>
                            </div>
                          </div>
                          <div className="text-left shrink-0">
                            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              {formatTime(log.createdAt)}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Quick Date Presets ───────────────────────────────────────────────
function DatePresets({ dateFrom, dateTo, setDateFrom, setDateTo, setCurrentPage }: {
  dateFrom: string; dateTo: string; setDateFrom: (v: string) => void; setDateTo: (v: string) => void; setCurrentPage: (v: number) => void
}) {
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  
  const presets = [
    {
      label: 'اليوم',
      getRange: () => {
        return { from: todayStr, to: todayStr }
      },
    },
    {
      label: 'هذا الأسبوع',
      getRange: () => {
        const startOfWeek = new Date(today)
        // Saturday is the start of the week in Arabic calendar (day 6)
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
  ]
  
  const isActive = (preset: typeof presets[0]) => {
    const range = preset.getRange()
    return dateFrom === range.from && dateTo === range.to
  }
  
  return (
    <div className="flex items-center gap-1.5">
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
            setDateFrom(range.from)
            setDateTo(range.to)
            setCurrentPage(1)
          }}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  )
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
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table')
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
    
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayActivity = all.filter((log: any) => new Date(log.createdAt) >= today).length
    
    const uniqueUsers = new Set(all.map((log: any) => log.user?.name).filter(Boolean)).size
    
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

  // ── CSV export data ────────────────────────────────────────────────
  const csvExportData = useMemo(() => {
    return filteredLogs.map((log: any) => ({
      'التاريخ': new Date(log.createdAt).toLocaleString('ar', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      'المستخدم': log.user?.name || '-',
      'الإجراء': actionConfig[log.action]?.label || log.action,
      'الوحدة': moduleLabels[log.module] || log.module,
      'التفاصيل': formatDetails(log.action, log.details),
      'IP': log.ipAddress || '-',
    }))
  }, [filteredLogs])

  // ── Pagination ─────────────────────────────────────────────────────
  const totalPages = Math.ceil(filteredLogs.length / pageSize)
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize)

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

      {/* ── Action Summary Bar ──────────────────────────────────────── */}
      {(logs || []).length > 0 && (
        <ActionSummaryBar logs={logs || []} />
      )}

      {/* ── Activity Heatmap ────────────────────────────────────────── */}
      {(logs || []).length > 0 && (
        <ActivityHeatmap logs={logs || []} />
      )}

      {/* ── Filters & Controls ──────────────────────────────────────── */}
      <div className="flex flex-col gap-3">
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

          {/* View Mode Toggle */}
          <div className="flex items-center border rounded-lg overflow-hidden">
            <Button
              variant="ghost"
              size="sm"
              className={`h-8 px-3 rounded-none gap-1.5 text-xs ${
                viewMode === 'table'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                  : 'text-muted-foreground'
              }`}
              onClick={() => setViewMode('table')}
            >
              <LayoutList className="w-3.5 h-3.5" />
              جدول
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={`h-8 px-3 rounded-none gap-1.5 text-xs ${
                viewMode === 'timeline'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                  : 'text-muted-foreground'
              }`}
              onClick={() => setViewMode('timeline')}
            >
              <GitBranch className="w-3.5 h-3.5" />
              خط زمني
            </Button>
          </div>

          {/* CSV Export */}
          <ExportButton
            data={csvExportData}
            filename={`سجل_النشاطات_${new Date().toISOString().split('T')[0]}`}
            columns={[
              { key: 'التاريخ', label: 'التاريخ' },
              { key: 'المستخدم', label: 'المستخدم' },
              { key: 'الإجراء', label: 'الإجراء' },
              { key: 'الوحدة', label: 'الوحدة' },
              { key: 'التفاصيل', label: 'التفاصيل' },
              { key: 'IP', label: 'IP' },
            ]}
          />
        </div>

        {/* Date Filters + Quick Presets */}
        <div className="flex flex-wrap items-center gap-3">
          <DatePresets
            dateFrom={dateFrom}
            dateTo={dateTo}
            setDateFrom={setDateFrom}
            setDateTo={setDateTo}
            setCurrentPage={setCurrentPage}
          />
          
          <div className="w-px h-5 bg-border mx-1" />
          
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
      ) : viewMode === 'timeline' ? (
        <>
          <TimelineView logs={paginatedLogs} />
          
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
                    if (start > 2) pages.splice(1, 0, -1)
                  }
                  if (end < totalPages) {
                    if (end < totalPages - 1) pages.push(-1)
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
                    if (start > 2) pages.splice(1, 0, -1)
                  }
                  if (end < totalPages) {
                    if (end < totalPages - 1) pages.push(-1)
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
