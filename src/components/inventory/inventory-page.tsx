'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/language-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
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
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  Edit,
  Building2,
  Boxes,
  TrendingDown,
  DollarSign,
  XCircle,
  BarChart3,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { ExportButton } from '@/components/ui/export-button'

// ── Stat Card ────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, colorClass, accent }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; colorClass: string; accent?: string
}) {
  return (
    <Card className={`relative overflow-hidden transition-shadow hover:shadow-md ${accent || ''}`}>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colorClass}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-2xl font-bold leading-none">{value}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          {sub && <p className="text-[10px] text-muted-foreground/70 mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Stock Status Dot ─────────────────────────────────────────────────
function StockDot({ status }: { status: 'ok' | 'low' | 'out' }) {
  const colors = {
    ok: 'bg-emerald-500',
    low: 'bg-amber-500',
    out: 'bg-red-500',
  }
  return (
    <span className={`inline-block w-2.5 h-2.5 rounded-full ${colors[status]} shrink-0`} />
  )
}

// ── Stock Progress ───────────────────────────────────────────────────
function StockProgress({ quantity, minQuantity }: { quantity: number; minQuantity: number }) {
  const maxRef = Math.max(minQuantity * 3, 1)
  const pct = Math.min(100, Math.round((quantity / maxRef) * 100))
  const color =
    quantity === 0
      ? '[&>div]:bg-red-500'
      : quantity <= minQuantity
        ? '[&>div]:bg-amber-500'
        : '[&>div]:bg-emerald-500'

  return (
    <div className="flex items-center gap-2 min-w-[100px]">
      <Progress value={pct} className={`h-2 flex-1 ${color}`} />
      <span className="text-xs text-muted-foreground w-8 text-left tabular-nums">{pct}%</span>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────
export function InventoryPage() {
  const { token, currentClinicId } = useAuthStore()
  const { t } = useLanguageStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  const { data: items, isLoading } = useQuery({
    queryKey: ['inventory', currentClinicId, categoryFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ clinicId: currentClinicId || '' })
      if (categoryFilter !== 'all') params.set('category', categoryFilter)
      const res = await fetch(`/api/inventory?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!currentClinicId,
  })

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...data, clinicId: currentClinicId }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setShowForm(false)
      setEditingItem(null)
      toast({ title: 'تم إضافة العنصر بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await fetch(`/api/inventory/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'فشل') }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setShowForm(false)
      setEditingItem(null)
      toast({ title: 'تم التحديث بنجاح' })
    },
    onError: (err) => { toast({ title: 'خطأ', description: err.message, variant: 'destructive' }) },
  })

  const filteredItems = (items || []).filter((item: any) =>
    !search || item.name.toLowerCase().includes(search.toLowerCase())
  )

  const categoryLabels: Record<string, string> = {
    consumable: 'مستهلكات',
    equipment: 'معدات',
    medication: 'أدوية',
  }

  // ── Computed Statistics ─────────────────────────────────────────────
  const inventoryStats = useMemo(() => {
    const all = items || []
    const totalItems = all.length
    const lowStock = all.filter((i: any) => i.quantity > 0 && i.quantity <= i.minQuantity).length
    const outOfStock = all.filter((i: any) => i.quantity === 0).length
    const totalValue = all.reduce((sum: number, i: any) => sum + (i.quantity * (i.unitPrice || 0)), 0)
    return { totalItems, lowStock, outOfStock, totalValue }
  }, [items])

  return (
    <div className="space-y-6" dir="rtl">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Boxes className="w-6 h-6 text-emerald-600" />
          {t('pages.inventory')}
        </h2>
        <div className="flex items-center gap-2">
          <ExportButton
            data={filteredItems.map((item: any) => {
              const isOut = item.quantity === 0
              const isLow = !isOut && item.quantity <= item.minQuantity
              return {
                name: item.name,
                category: categoryLabels[item.category] || item.category || '-',
                quantity: item.quantity,
                minQuantity: item.minQuantity,
                unitPrice: item.unitPrice || 0,
                status: isOut ? 'نفذ' : isLow ? 'منخفض' : 'متوفر',
              }
            })}
            filename={`المخزون_${new Date().toISOString().split('T')[0]}`}
            columns={[
              { key: 'name', label: 'الاسم' },
              { key: 'category', label: 'الفئة' },
              { key: 'quantity', label: 'الكمية' },
              { key: 'minQuantity', label: 'الحد الأدنى' },
              { key: 'unitPrice', label: 'السعر' },
              { key: 'status', label: 'الحالة' },
            ]}
          />
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => { setEditingItem(null); setShowForm(true) }}>
            <Plus className="w-4 h-4 ml-1" />
            إضافة عنصر
          </Button>
        </div>
      </div>

      {/* ── Summary Statistics ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          icon={Package}
          label={t('inventory.totalItems')}
          value={inventoryStats.totalItems}
          colorClass="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        />
        <StatCard
          icon={TrendingDown}
          label={t('inventory.lowStock')}
          value={inventoryStats.lowStock}
          colorClass="bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
          accent={inventoryStats.lowStock > 0 ? 'border-amber-300 dark:border-amber-700' : ''}
        />
        <StatCard
          icon={DollarSign}
          label={t('inventory.totalValue')}
          value={`${inventoryStats.totalValue.toLocaleString()} ج.م`}
          colorClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
        />
        <StatCard
          icon={XCircle}
          label={t('inventory.outOfStock')}
          value={inventoryStats.outOfStock}
          colorClass="bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300"
          accent={inventoryStats.outOfStock > 0 ? 'border-red-300 dark:border-red-700' : ''}
        />
      </div>

      {/* ── Filters ────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="بحث..." value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9 max-w-xs" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="الفئة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الفئات</SelectItem>
            <SelectItem value="consumable">مستهلكات</SelectItem>
            <SelectItem value="equipment">معدات</SelectItem>
            <SelectItem value="medication">أدوية</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ── Content ────────────────────────────────────────────────── */}
      {!currentClinicId ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">الرجاء اختيار عيادة من القائمة أعلاه</p>
            <p className="text-sm mt-1">يجب تحديد عيادة لعرض بيانات المخزون</p>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : filteredItems.length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/20 flex items-center justify-center mx-auto mb-4">
              <Package className="w-10 h-10 text-emerald-500 dark:text-emerald-400" />
            </div>
            <p className="text-lg font-medium text-muted-foreground">
              {search ? 'لا توجد نتائج' : 'لا توجد عناصر'}
            </p>
            <p className="text-sm text-muted-foreground/70 mt-1 max-w-sm mx-auto">
              {search
                ? `لم يتم العثور على عناصر مطابقة لـ "${search}"`
                : 'أضف عناصر المخزون لتتبع الكميات والمستلزمات الطبية'}
            </p>
            {!search && (
              <Button
                className="mt-4 bg-emerald-600 hover:bg-emerald-700"
                onClick={() => { setEditingItem(null); setShowForm(true) }}
              >
                <Plus className="w-4 h-4 ml-1" />
                إضافة أول عنصر
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الحالة</TableHead>
                <TableHead>الاسم</TableHead>
                <TableHead>الفئة</TableHead>
                <TableHead>الكمية</TableHead>
                <TableHead>الحد الأدنى</TableHead>
                <TableHead>مستوى المخزون</TableHead>
                <TableHead>الوحدة</TableHead>
                <TableHead>سعر الوحدة</TableHead>
                <TableHead>القيمة الإجمالية</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item: any) => {
                const isOut = item.quantity === 0
                const isLow = !isOut && item.quantity <= item.minQuantity
                const stockStatus: 'ok' | 'low' | 'out' = isOut ? 'out' : isLow ? 'low' : 'ok'
                const totalValue = (item.quantity || 0) * (item.unitPrice || 0)

                return (
                  <TableRow
                    key={item.id}
                    className={`
                      transition-colors
                      ${isOut ? 'bg-red-50/80 dark:bg-red-950/20' : ''}
                      ${isLow ? 'bg-amber-50/60 dark:bg-amber-950/15' : ''}
                      hover:bg-muted/50
                    `}
                  >
                    <TableCell>
                      <StockDot status={stockStatus} />
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {item.name}
                        {(isLow || isOut) && (
                          <AlertTriangle className={`w-4 h-4 ${isOut ? 'text-red-500' : 'text-amber-500'}`} />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{categoryLabels[item.category] || item.category || '-'}</TableCell>
                    <TableCell>
                      <span className={`font-semibold tabular-nums ${isOut ? 'text-red-600 dark:text-red-400' : isLow ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                        {item.quantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{item.minQuantity}</TableCell>
                    <TableCell>
                      <StockProgress quantity={item.quantity} minQuantity={item.minQuantity} />
                    </TableCell>
                    <TableCell>{item.unit || '-'}</TableCell>
                    <TableCell className="tabular-nums">{item.unitPrice?.toLocaleString()} ج.م</TableCell>
                    <TableCell>
                      <span className="font-medium tabular-nums">{totalValue.toLocaleString()} ج.م</span>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => { setEditingItem(item); setShowForm(true) }}>
                        <Edit className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <InventoryFormDialog
        open={showForm}
        onOpenChange={(open) => { setShowForm(open); if (!open) setEditingItem(null) }}
        item={editingItem}
        onSubmit={(data) => {
          if (editingItem) {
            updateMutation.mutate({ id: editingItem.id, data })
          } else {
            createMutation.mutate(data)
          }
        }}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}

function InventoryFormDialog({ open, onOpenChange, item, onSubmit, isPending }: {
  open: boolean; onOpenChange: (o: boolean) => void; item: any; onSubmit: (d: any) => void; isPending: boolean
}) {
  const [form, setForm] = useState({
    name: '', category: 'consumable', quantity: 0, minQuantity: 5,
    unit: '', unitPrice: 0, supplier: '', autoDeduct: false,
  })

  const [prevItem, setPrevItem] = useState(item)
  const [prevOpen, setPrevOpen] = useState(open)
  if (item !== prevItem || (open && !prevOpen)) {
    setPrevItem(item)
    setPrevOpen(open)
    if (item) {
      setForm({
        name: item.name || '', category: item.category || 'consumable',
        quantity: item.quantity || 0, minQuantity: item.minQuantity || 5,
        unit: item.unit || '', unitPrice: item.unitPrice || 0,
        supplier: item.supplier || '', autoDeduct: item.autoDeduct || false,
      })
    } else {
      setForm({ name: '', category: 'consumable', quantity: 0, minQuantity: 5, unit: '', unitPrice: 0, supplier: '', autoDeduct: false })
    }
  }
  if (!open && prevOpen) {
    setPrevOpen(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>{item ? 'تعديل العنصر' : 'إضافة عنصر جديد'}</DialogTitle>
          <DialogDescription className="sr-only">
            {item ? 'نموذج تعديل بيانات عنصر المخزون' : 'نموذج إضافة عنصر جديد للمخزون'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>الاسم *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>الفئة</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="consumable">مستهلكات</SelectItem>
                  <SelectItem value="equipment">معدات</SelectItem>
                  <SelectItem value="medication">أدوية</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الكمية</Label>
              <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>الحد الأدنى</Label>
              <Input type="number" value={form.minQuantity} onChange={(e) => setForm({ ...form, minQuantity: parseInt(e.target.value) || 5 })} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>الوحدة</Label>
              <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="قطعة، صندوق، زجاجة" />
            </div>
            <div className="space-y-2">
              <Label>سعر الوحدة</Label>
              <Input type="number" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: parseFloat(e.target.value) || 0 })} dir="ltr" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>المورد</Label>
            <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={form.autoDeduct} onCheckedChange={(v) => setForm({ ...form, autoDeduct: v })} />
            <Label>خص تلقائي عند الاستخدام</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isPending}>
              {isPending ? 'جاري الحفظ...' : item ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
