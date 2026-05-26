'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Stethoscope,
  Plus,
  Edit,
  ToggleLeft,
  ToggleRight,
  Building2,
  Search,
  LayoutGrid,
  List,
  Clock,
  DollarSign,
  CheckCircle,
  BarChart3,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

function StatCard({
  title,
  value,
  icon: Icon,
  gradient,
}: {
  title: string
  value: number | string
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

export function ServicesPage() {
  const { token, currentClinicId } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingService, setEditingService] = useState<any>(null)
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table')
  const [search, setSearch] = useState('')

  const { data: services, isLoading } = useQuery({
    queryKey: ['services', currentClinicId],
    queryFn: async () => {
      const res = await fetch(`/api/services?clinicId=${currentClinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Failed to load services')
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  // Compute stats
  const stats = useMemo(() => {
    const all = services || []
    const active = all.filter((s: any) => s.isActive)
    const totalPrice = all.reduce((sum: number, s: any) => sum + (s.price || 0), 0)
    const avgPrice = all.length > 0 ? Math.round(totalPrice / all.length) : 0
    return {
      total: all.length,
      active: active.length,
      avgPrice,
      totalValue: totalPrice,
    }
  }, [services])

  // Filter services by search
  const filteredServices = useMemo(() => {
    const all = services || []
    if (!search.trim()) return all
    const q = search.trim().toLowerCase()
    return all.filter(
      (s: any) =>
        s.name?.toLowerCase().includes(q) ||
        s.nameEn?.toLowerCase().includes(q)
    )
  }, [services, search])

  const createMutation = useMutation({
    mutationFn: async (serviceData: any) => {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...serviceData, clinicId: currentClinicId }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء الخدمة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] })
      setShowForm(false)
      setEditingService(null)
      toast({ title: 'تم إضافة الخدمة بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data: serviceData }: { id: string; data: any }) => {
      const res = await fetch(`/api/services/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(serviceData),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث الخدمة')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] })
      setShowForm(false)
      setEditingService(null)
      toast({ title: 'تم تحديث الخدمة بنجاح' })
    },
    onError: (err) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' })
    },
  })

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/services/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive }),
      })
      if (!res.ok) throw new Error('فشل تحديث الحالة')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] })
      toast({ title: 'تم تحديث الحالة' })
    },
  })

  // Card color palette for service cards
  const CARD_COLORS = [
    'from-emerald-500 to-teal-600',
    'from-teal-500 to-green-600',
    'from-green-500 to-emerald-600',
    'from-cyan-500 to-teal-600',
    'from-emerald-600 to-green-700',
    'from-teal-600 to-emerald-700',
  ]

  function getCardColor(name: string) {
    let hash = 0
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return CARD_COLORS[Math.abs(hash) % CARD_COLORS.length]
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">الخدمات</h2>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700"
          onClick={() => {
            setEditingService(null)
            setShowForm(true)
          }}
        >
          <Plus className="w-4 h-4 ml-1" />
          إضافة خدمة
        </Button>
      </div>

      {!currentClinicId ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">الرجاء اختيار عيادة من القائمة أعلاه</p>
            <p className="text-sm mt-1">يجب تحديد عيادة لعرض بيانات الخدمات</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Statistics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="إجمالي الخدمات"
              value={stats.total}
              icon={Stethoscope}
              gradient="from-emerald-500 to-emerald-600"
            />
            <StatCard
              title="الخدمات النشطة"
              value={stats.active}
              icon={CheckCircle}
              gradient="from-teal-500 to-teal-600"
            />
            <StatCard
              title="متوسط السعر"
              value={`${stats.avgPrice.toLocaleString()} ر.س`}
              icon={DollarSign}
              gradient="from-green-500 to-green-600"
            />
            <StatCard
              title="إجمالي القيمة"
              value={`${stats.totalValue.toLocaleString()} ر.س`}
              icon={BarChart3}
              gradient="from-cyan-500 to-cyan-600"
            />
          </div>

          {/* Search + View Toggle */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : filteredServices.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="py-16 text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
                  <Stethoscope className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-lg font-semibold mb-1">
                  {search ? 'لا توجد نتائج' : 'لا توجد خدمات بعد'}
                </h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  {search
                    ? `لم يتم العثور على خدمات مطابقة لـ "${search}"`
                    : 'ابدأ بإضافة أول خدمة إلى العيادة'}
                </p>
                {!search && (
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => {
                      setEditingService(null)
                      setShowForm(true)
                    }}
                  >
                    <Plus className="w-4 h-4 ml-1" />
                    إضافة أول خدمة
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : viewMode === 'card' ? (
            /* Card View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredServices.map((service: any, index: number) => (
                <Card
                  key={service.id}
                  className="hover:shadow-lg transition-all duration-300 overflow-hidden animate-fade-in-up group"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  {/* Gradient Header */}
                  <div className={`h-24 bg-gradient-to-br ${getCardColor(service.name)} p-4 text-white relative`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/20">
                          <Stethoscope className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-base leading-tight">{service.name}</h3>
                          {service.nameEn && (
                            <p className="text-xs text-white/70" dir="ltr">{service.nameEn}</p>
                          )}
                        </div>
                      </div>
                      <Badge className={`text-xs ${service.isActive ? 'bg-white/25 text-white' : 'bg-black/20 text-white/80'}`}>
                        {service.isActive ? 'نشطة' : 'معطلة'}
                      </Badge>
                    </div>
                    {/* Price prominently displayed */}
                    <div className="absolute bottom-3 left-3">
                      <span className="text-2xl font-bold">{service.price.toLocaleString()}</span>
                      <span className="text-sm text-white/80 mr-1">ر.س</span>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      {service.duration && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{service.duration} دقيقة</span>
                        </div>
                      )}
                      {service.description && (
                        <p className="truncate text-xs">{service.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                        onClick={() => {
                          setEditingService(service)
                          setShowForm(true)
                        }}
                      >
                        <Edit className="w-3.5 h-3.5 ml-1" />
                        تعديل
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                        onClick={() =>
                          toggleActiveMutation.mutate({ id: service.id, isActive: !service.isActive })
                        }
                      >
                        {service.isActive ? (
                          <>
                            <ToggleRight className="w-3.5 h-3.5 ml-1 text-red-500" />
                            تعطيل
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-3.5 h-3.5 ml-1 text-green-500" />
                            تفعيل
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            /* Table View */
            <div className="rounded-xl border overflow-hidden shadow-sm bg-white dark:bg-background">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gradient-to-l from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/30 dark:via-teal-950/30 dark:to-emerald-950/30 hover:from-emerald-50 hover:via-teal-50 hover:to-emerald-50 dark:hover:from-emerald-950/30 dark:hover:via-teal-950/30 dark:hover:to-emerald-950/30">
                    <TableHead>الاسم</TableHead>
                    <TableHead>الاسم بالإنجليزية</TableHead>
                    <TableHead>السعر</TableHead>
                    <TableHead>المدة</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredServices.map((service: any, index: number) => (
                    <TableRow
                      key={service.id}
                      className={`hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 transition-colors ${index % 2 === 1 ? 'bg-muted/30' : ''} animate-row-in`}
                      style={{ '--row-index': index } as React.CSSProperties}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-md bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                            <Stethoscope className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          </div>
                          <span className="font-medium">{service.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground" dir="ltr">{service.nameEn || '-'}</TableCell>
                      <TableCell className="font-semibold text-emerald-700 dark:text-emerald-400">{service.price.toLocaleString()} ر.س</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{service.duration} دقيقة</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={service.isActive ? 'default' : 'secondary'}
                          className={service.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : ''}
                        >
                          {service.isActive ? 'نشطة' : 'معطلة'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingService(service)
                              setShowForm(true)
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              toggleActiveMutation.mutate({ id: service.id, isActive: !service.isActive })
                            }
                          >
                            {service.isActive ? (
                              <ToggleRight className="w-4 h-4 text-red-500" />
                            ) : (
                              <ToggleLeft className="w-4 h-4 text-green-500" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      {/* Service Form Dialog */}
      <ServiceFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open)
          if (!open) setEditingService(null)
        }}
        service={editingService}
        onSubmit={(serviceData) => {
          if (editingService) {
            updateMutation.mutate({ id: editingService.id, data: serviceData })
          } else {
            createMutation.mutate(serviceData)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}

function ServiceFormDialog({
  open,
  onOpenChange,
  service,
  onSubmit,
  isPending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  service: any
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const [form, setForm] = useState({
    name: '',
    nameEn: '',
    price: 0,
    duration: 30,
    description: '',
  })

  const prevService = useState(service)[0]
  if (service !== prevService) {
    if (service) {
      setForm({
        name: service.name || '',
        nameEn: service.nameEn || '',
        price: service.price || 0,
        duration: service.duration || 30,
        description: service.description || '',
      })
    } else {
      setForm({ name: '', nameEn: '', price: 0, duration: 30, description: '' })
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>{service ? 'تعديل الخدمة' : 'إضافة خدمة جديدة'}</DialogTitle>
          <DialogDescription className="sr-only">
            {service ? 'نموذج تعديل بيانات الخدمة' : 'نموذج إضافة خدمة جديدة'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>الاسم *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>الاسم بالإنجليزية</Label>
            <Input
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              dir="ltr"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>السعر (ر.س) *</Label>
              <Input
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
                dir="ltr"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>المدة (دقيقة)</Label>
              <Input
                type="number"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) || 30 })}
                dir="ltr"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>الوصف</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : service ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
