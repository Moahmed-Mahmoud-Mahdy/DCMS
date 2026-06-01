'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { Card, CardContent } from '@/components/ui/card'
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
  Plus,
  Search,
  Users,
  UserPlus,
  Phone,
  Edit,
  Archive,
  ArchiveRestore,
  Eye,
  Building2,
  CheckCircle,
  LayoutGrid,
  List,
  ChevronRight,
  ChevronLeft,
  Mail,
  Calendar,
  UserCircle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { ExportButton } from '@/components/ui/export-button'

// Avatar color palette
const AVATAR_COLORS = [
  'bg-emerald-500',
  'bg-teal-500',
  'bg-green-500',
  'bg-cyan-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-violet-500',
  'bg-sky-500',
  'bg-indigo-500',
  'bg-fuchsia-500',
]

function getAvatarColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function PatientAvatar({ name, gender }: { name: string; gender?: string | null }) {
  const color = getAvatarColor(name)
  const letter = name.charAt(0)
  return (
    <div className={`w-9 h-9 rounded-full ${color} flex items-center justify-center text-white font-bold text-sm shrink-0`}>
      {letter}
    </div>
  )
}

function StatCard({
  title,
  value,
  icon: Icon,
  gradient,
}: {
  title: string
  value: number
  icon: React.ElementType
  gradient: string
}) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02]">
      <CardContent className="p-0">
        <div className={`bg-gradient-to-br ${gradient} p-4 text-white`}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/20">
              <Icon className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-white/80 mt-1">{title}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export function PatientsPage() {
  const { token, currentClinicId } = useAuthStore()
  const navigate = useNavigationStore((s) => s.navigate)
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingPatient, setEditingPatient] = useState<any>(null)
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [page, setPage] = useState(1)
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table')
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null)
  const limit = 20

  // Stats query
  const { data: stats } = useQuery({
    queryKey: ['patient-stats', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/patients/stats?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load stats')
      return res.json() as Promise<{ total: number; newThisMonth: number; active: number; archived: number }>
    },
    enabled: !!currentClinicId,
  })

  // Patients list query
  const { data, isLoading } = useQuery({
    queryKey: ['patients', currentClinicId, search, showArchived, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        clinicId: currentClinicId || '',
        search,
        archived: showArchived.toString(),
        page: page.toString(),
        limit: limit.toString(),
      })
      const res = await fetch(`/api/patients?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load patients')
      return res.json() as Promise<{ patients: any[]; total: number }>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (patientData: any) => {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...patientData, clinicId: currentClinicId }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء المريض')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] })
      queryClient.invalidateQueries({ queryKey: ['patient-stats'] })
      setShowForm(false)
      setEditingPatient(null)
      toast({ title: 'تم إضافة المريض بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data: patientData }: { id: string; data: any }) => {
      const res = await fetch(`/api/patients/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patientData),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث المريض')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] })
      queryClient.invalidateQueries({ queryKey: ['patient-stats'] })
      setShowForm(false)
      setEditingPatient(null)
      toast({ title: 'تم تحديث المريض بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const archiveMutation = useMutation({
    mutationFn: async ({ id, isArchived }: { id: string; isArchived: boolean }) => {
      const res = await fetch(`/api/patients/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isArchived }),
      })
      if (!res.ok) throw new Error('فشل تحديث الحالة')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] })
      queryClient.invalidateQueries({ queryKey: ['patient-stats'] })
      toast({ title: 'تم تحديث الحالة' })
    },
  })

  const rawPatients = data?.patients || []

  // Apply sorting
  const patients = useMemo(() => {
    if (!sortConfig) return rawPatients
    const sorted = [...rawPatients].sort((a: any, b: any) => {
      let valA: any
      let valB: any
      switch (sortConfig.key) {
        case 'name':
          valA = (a.name || '').toLowerCase()
          valB = (b.name || '').toLowerCase()
          break
        case 'phone':
          valA = a.phone || ''
          valB = b.phone || ''
          break
        case 'createdAt':
          valA = a.createdAt ? new Date(a.createdAt).getTime() : 0
          valB = b.createdAt ? new Date(b.createdAt).getTime() : 0
          break
        default:
          return 0
      }
      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [rawPatients, sortConfig])

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return prev.direction === 'asc' ? { key, direction: 'desc' } : null
      }
      return { key, direction: 'asc' }
    })
    setPage(1)
  }

  const totalPages = data ? Math.ceil(data.total / limit) : 0

  // Pagination range
  const paginationRange = useMemo(() => {
    if (totalPages <= 1) return []
    const range: number[] = []
    let start = Math.max(1, page - 2)
    const end = Math.min(totalPages, start + 4)
    start = Math.max(1, end - 4)
    for (let i = start; i <= end; i++) {
      range.push(i)
    }
    return range
  }, [page, totalPages])

  // No clinic selected
  if (!currentClinicId) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">المرضى</h2>
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <Building2 className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium">الرجاء اختيار عيادة من القائمة أعلاه</p>
            <p className="text-sm mt-1 text-muted-foreground/70">يجب تحديد عيادة لعرض بيانات المرضى</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">المرضى</h2>
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={showArchived ? 'archived' : 'active'} onValueChange={(v) => { setShowArchived(v === 'archived'); setPage(1) }}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">نشطين</SelectItem>
              <SelectItem value="archived">مؤرشفة</SelectItem>
            </SelectContent>
          </Select>
          <ExportButton
            data={patients.map((p: any) => ({
              name: p.name,
              phone: p.phone || '',
              email: p.email || '',
              gender: p.gender === 'male' ? 'ذكر' : p.gender === 'female' ? 'أنثى' : '',
              isArchived: p.isArchived ? 'مؤرشفة' : 'نشط',
            }))}
            filename={`المرضى_${new Date().toISOString().split('T')[0]}`}
            columns={[
              { key: 'name', label: 'الاسم' },
              { key: 'phone', label: 'الهاتف' },
              { key: 'email', label: 'البريد' },
              { key: 'gender', label: 'الجنس' },
              { key: 'isArchived', label: 'الحالة' },
            ]}
          />
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => {
              setEditingPatient(null)
              setShowForm(true)
            }}
          >
            <Plus className="w-4 h-4 ml-1" />
            إضافة مريض
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي المرضى"
          value={stats?.total ?? 0}
          icon={Users}
          gradient="from-emerald-500 to-emerald-600"
        />
        <StatCard
          title="جدد هذا الشهر"
          value={stats?.newThisMonth ?? 0}
          icon={UserPlus}
          gradient="from-teal-500 to-teal-600"
        />
        <StatCard
          title="المرضى النشطين"
          value={stats?.active ?? 0}
          icon={CheckCircle}
          gradient="from-green-500 to-green-600"
        />
        <StatCard
          title="المؤرشفة"
          value={stats?.archived ?? 0}
          icon={Archive}
          gradient="from-gray-400 to-gray-500"
        />
      </div>

      {/* Search + View Toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو رقم الهاتف..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pr-9"
          />
        </div>
        <div className="flex items-center border rounded-lg overflow-hidden">
          <Button
            variant={viewMode === 'table' ? 'default' : 'ghost'}
            size="sm"
            className={`rounded-none ${viewMode === 'table' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
            onClick={() => setViewMode('table')}
          >
            <List className="w-4 h-4 ml-1" />
            جدول
          </Button>
          <Button
            variant={viewMode === 'card' ? 'default' : 'ghost'}
            size="sm"
            className={`rounded-none ${viewMode === 'card' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
            onClick={() => setViewMode('card')}
          >
            <LayoutGrid className="w-4 h-4 ml-1" />
            بطاقات
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : patients.length === 0 ? (
        /* Empty State */
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
              <UserCircle className="w-10 h-10 text-emerald-400" />
            </div>
            <h3 className="text-lg font-semibold mb-1">
              {search ? 'لا توجد نتائج' : 'لا يوجد مرضى بعد'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
              {search
                ? `لم يتم العثور على مرضى مطابقين لـ "${search}"`
                : 'ابدأ بإضافة أول مريض إلى العيادة'}
            </p>
            {!search && (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => {
                  setEditingPatient(null)
                  setShowForm(true)
                }}
              >
                <Plus className="w-4 h-4 ml-1" />
                إضافة أول مريض
              </Button>
            )}
          </CardContent>
        </Card>
      ) : viewMode === 'card' ? (
        /* Card View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {patients.map((patient: any) => (
            <Card
              key={patient.id}
              className="hover:shadow-md transition-all duration-200 hover:border-emerald-200 dark:hover:border-emerald-800 group cursor-pointer"
              onClick={() => navigate('patient-detail', { id: patient.id })}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <PatientAvatar name={patient.name} gender={patient.gender} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold truncate">{patient.name}</p>
                      {patient.gender && (
                        <span className={`text-sm ${patient.gender === 'male' ? 'text-blue-500' : 'text-pink-500'}`}>
                          {patient.gender === 'male' ? '♂' : '♀'}
                        </span>
                      )}
                    </div>
                    {patient.phone && (
                      <div className="flex items-center gap-1.5 mt-1 text-sm text-muted-foreground">
                        <Phone className="w-3.5 h-3.5" />
                        <span dir="ltr" className="text-right">{patient.phone}</span>
                      </div>
                    )}
                    {patient.email && (
                      <div className="flex items-center gap-1.5 mt-0.5 text-sm text-muted-foreground truncate">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span dir="ltr" className="truncate">{patient.email}</span>
                      </div>
                    )}
                  </div>
                  <Badge
                    variant={patient.isArchived ? 'secondary' : 'default'}
                    className={`shrink-0 ${patient.isArchived ? '' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}
                  >
                    {patient.isArchived ? 'مؤرشفة' : 'نشط'}
                  </Badge>
                </div>
                {/* Card Actions */}
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
                  {patient.updatedAt && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(patient.updatedAt).toLocaleDateString('ar')}
                    </span>
                  )}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => { e.stopPropagation(); navigate('patient-detail', { id: patient.id }) }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingPatient(patient)
                        setShowForm(true)
                      }}
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation()
                        archiveMutation.mutate({ id: patient.id, isArchived: !patient.isArchived })
                      }}
                    >
                      {patient.isArchived ? (
                        <ArchiveRestore className="w-3.5 h-3.5" />
                      ) : (
                        <Archive className="w-3.5 h-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-xl border overflow-hidden shadow-sm">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead
                    className="cursor-pointer select-none hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    onClick={() => handleSort('name')}
                  >
                    <span className={`inline-flex items-center gap-1 ${sortConfig?.key === 'name' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      الاسم
                      {sortConfig?.key === 'name' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </span>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer select-none hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    onClick={() => handleSort('phone')}
                  >
                    <span className={`inline-flex items-center gap-1 ${sortConfig?.key === 'phone' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      الهاتف
                      {sortConfig?.key === 'phone' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </span>
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">البريد</TableHead>
                  <TableHead
                    className="hidden xl:table-cell cursor-pointer select-none hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    onClick={() => handleSort('createdAt')}
                  >
                    <span className={`inline-flex items-center gap-1 ${sortConfig?.key === 'createdAt' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      آخر زيارة
                      {sortConfig?.key === 'createdAt' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </span>
                  </TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map((patient: any, index: number) => (
                  <TableRow
                    key={patient.id}
                    className={`hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 transition-colors cursor-pointer ${index % 2 === 1 ? 'bg-muted/30' : ''} animate-row-in`}
                    style={{ '--row-index': index } as React.CSSProperties}
                    onClick={() => navigate('patient-detail', { id: patient.id })}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <PatientAvatar name={patient.name} gender={patient.gender} />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium">{patient.name}</span>
                            {patient.gender && (
                              <span className={`text-sm ${patient.gender === 'male' ? 'text-blue-500' : 'text-pink-500'}`}>
                                {patient.gender === 'male' ? '♂' : '♀'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                        <span dir="ltr" className="text-right">{patient.phone}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {patient.email ? (
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                          <span dir="ltr" className="truncate max-w-[180px]">{patient.email}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      {patient.updatedAt ? new Date(patient.updatedAt).toLocaleDateString('ar') : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={patient.isArchived ? 'secondary' : 'default'}
                        className={patient.isArchived ? '' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}
                      >
                        {patient.isArchived ? 'مؤرشفة' : 'نشط'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
                          onClick={() => navigate('patient-detail', { id: patient.id })}
                          title="عرض"
                        >
                          <Eye className="w-4 h-4 text-emerald-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditingPatient(patient)
                            setShowForm(true)
                          }}
                          title="تعديل"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            archiveMutation.mutate({
                              id: patient.id,
                              isArchived: !patient.isArchived,
                            })
                          }
                          title={patient.isArchived ? 'استعادة' : 'أرشفة'}
                        >
                          {patient.isArchived ? (
                            <ArchiveRestore className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Archive className="w-4 h-4 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List (shown only on small screens in table mode) */}
          <div className="md:hidden divide-y">
            {patients.map((patient: any) => (
              <div
                key={patient.id}
                className="p-4 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 transition-colors cursor-pointer"
                onClick={() => navigate('patient-detail', { id: patient.id })}
              >
                <div className="flex items-center gap-3">
                  <PatientAvatar name={patient.name} gender={patient.gender} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium truncate">{patient.name}</span>
                      {patient.gender && (
                        <span className={`text-sm ${patient.gender === 'male' ? 'text-blue-500' : 'text-pink-500'}`}>
                          {patient.gender === 'male' ? '♂' : '♀'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-sm text-muted-foreground">
                      <Phone className="w-3.5 h-3.5" />
                      <span dir="ltr">{patient.phone}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge
                      variant={patient.isArchived ? 'secondary' : 'default'}
                      className={`text-xs ${patient.isArchived ? '' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}
                    >
                      {patient.isArchived ? 'مؤرشفة' : 'نشط'}
                    </Badge>
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate('patient-detail', { id: patient.id })}>
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingPatient(patient); setShowForm(true) }}>
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => archiveMutation.mutate({ id: patient.id, isArchived: !patient.isArchived })}>
                        {patient.isArchived ? <ArchiveRestore className="w-3.5 h-3.5 text-emerald-600" /> : <Archive className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pagination with page numbers */}
      {data && data.total > limit && (
        <div className="flex items-center justify-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
          {paginationRange.map((p) => (
            <Button
              key={p}
              variant={p === page ? 'default' : 'outline'}
              size="icon"
              className={`h-8 w-8 ${p === page ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
              onClick={() => setPage(p)}
            >
              {p}
            </Button>
          ))}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground mr-2">
            {data.total} مريض
          </span>
        </div>
      )}

      {/* Patient Form Dialog */}
      <PatientFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open)
          if (!open) setEditingPatient(null)
        }}
        patient={editingPatient}
        onSubmit={(patientData) => {
          if (editingPatient) {
            updateMutation.mutate({ id: editingPatient.id, data: patientData })
          } else {
            createMutation.mutate(patientData)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />

      {/* Quick Add Patient FAB */}
      <button
        type="button"
        onClick={() => {
          setEditingPatient(null)
          setShowForm(true)
        }}
        className="fixed bottom-6 left-6 z-50 group"
        aria-label="إضافة مريض جديد"
      >
        {/* Tooltip */}
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 px-3 py-1.5 text-xs font-medium text-white bg-gray-800 dark:bg-gray-700 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-lg">
          إضافة مريض جديد
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-gray-800 dark:border-t-gray-700" />
        </span>
        {/* Pulse ring */}
        <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-30" />
        {/* Button */}
        <span className="relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 hover:scale-110 transition-all duration-300">
          <Plus className="w-6 h-6" />
        </span>
      </button>
    </div>
  )
}

function PatientFormDialog({
  open,
  onOpenChange,
  patient,
  onSubmit,
  isPending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  patient: any
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    phone2: '',
    email: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    medicalNotes: '',
    allergies: '',
  })

  // Update form when patient changes or dialog opens
  const [prevPatient, setPrevPatient] = useState(patient)
  const [prevOpen, setPrevOpen] = useState(open)
  if (patient !== prevPatient || (open && !prevOpen)) {
    setPrevPatient(patient)
    setPrevOpen(open)
    if (patient) {
      setForm({
        name: patient.name || '',
        phone: patient.phone || '',
        phone2: patient.phone2 || '',
        email: patient.email || '',
        dateOfBirth: patient.dateOfBirth ? new Date(patient.dateOfBirth).toISOString().split('T')[0] : '',
        gender: patient.gender || '',
        address: patient.address || '',
        medicalNotes: patient.medicalNotes || '',
        allergies: patient.allergies || '',
      })
    } else {
      setForm({ name: '', phone: '', phone2: '', email: '', dateOfBirth: '', gender: '', address: '', medicalNotes: '', allergies: '' })
    }
  }
  if (!open && prevOpen) {
    setPrevOpen(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{patient ? 'تعديل المريض' : 'إضافة مريض جديد'}</DialogTitle>
          <DialogDescription className="sr-only">
            {patient ? 'نموذج تعديل بيانات المريض' : 'نموذج إضافة مريض جديد'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>الاسم *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف *</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                dir="ltr"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>رقم هاتف إضافي</Label>
              <Input
                value={form.phone2}
                onChange={(e) => setForm({ ...form, phone2: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>تاريخ الميلاد</Label>
              <Input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>الجنس</Label>
              <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الجنس" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">ذكر</SelectItem>
                  <SelectItem value="female">أنثى</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>العنوان</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>ملاحظات طبية</Label>
            <Textarea
              value={form.medicalNotes}
              onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>الحساسية</Label>
            <Textarea
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              rows={2}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : patient ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
