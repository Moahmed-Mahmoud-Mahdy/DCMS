'use client'

import { useState } from 'react'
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
import { Package, Plus, Search, AlertTriangle, Edit, Building2 } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function InventoryPage() {
  const { token, currentClinicId } = useAuthStore()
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">المخزون</h2>
        <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => { setEditingItem(null); setShowForm(true) }}>
          <Plus className="w-4 h-4 ml-1" />
          إضافة عنصر
        </Button>
      </div>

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
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد عناصر</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الاسم</TableHead>
                <TableHead>الفئة</TableHead>
                <TableHead>الكمية</TableHead>
                <TableHead>الحد الأدنى</TableHead>
                <TableHead>الوحدة</TableHead>
                <TableHead>سعر الوحدة</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item: any) => {
                const isLow = item.quantity <= item.minQuantity
                return (
                  <TableRow key={item.id} className={isLow ? 'bg-red-50' : ''}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {item.name}
                        {isLow && <AlertTriangle className="w-4 h-4 text-red-500" />}
                      </div>
                    </TableCell>
                    <TableCell>{categoryLabels[item.category] || item.category || '-'}</TableCell>
                    <TableCell className={isLow ? 'text-red-600 font-bold' : ''}>{item.quantity}</TableCell>
                    <TableCell>{item.minQuantity}</TableCell>
                    <TableCell>{item.unit || '-'}</TableCell>
                    <TableCell>{item.unitPrice?.toLocaleString()} ر.س</TableCell>
                    <TableCell>
                      {isLow ? (
                        <Badge className="bg-red-100 text-red-700">مخزون منخفض</Badge>
                      ) : (
                        <Badge className="bg-green-100 text-green-700">متوفر</Badge>
                      )}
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

  const prevItem = useState(item)[0]
  if (item !== prevItem) {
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
