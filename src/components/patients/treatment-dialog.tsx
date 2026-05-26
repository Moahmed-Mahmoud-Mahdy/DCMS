'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Loader2 } from 'lucide-react'
import { toothNames } from './dental-chart-utils'
import { toast } from 'sonner'

type TreatmentStatus = 'treated' | 'in_progress' | 'needs_attention' | 'scheduled'

const statusOptions: { value: TreatmentStatus; label: string; color: string }[] = [
  { value: 'treated', label: 'تم علاجه', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  { value: 'in_progress', label: 'قيد العلاج', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  { value: 'needs_attention', label: 'يحتاج علاج', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  { value: 'scheduled', label: 'مجدول', color: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400' },
]

interface TreatmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  toothNumber: number
  patientId: string
  clinicId: string
  existingTreatment?: {
    id: string
    serviceId: string
    status: string
    notes?: string
  } | null
}

export function TreatmentDialog({
  open,
  onOpenChange,
  toothNumber,
  patientId,
  clinicId,
  existingTreatment,
}: TreatmentDialogProps) {
  const { token } = useAuthStore()
  const queryClient = useQueryClient()

  const [serviceId, setServiceId] = useState(existingTreatment?.serviceId || '')
  const [status, setStatus] = useState<TreatmentStatus>((existingTreatment?.status as TreatmentStatus) || 'needs_attention')
  const [notes, setNotes] = useState(existingTreatment?.notes || '')

  // Fetch services for this clinic
  const { data: services = [] } = useQuery({
    queryKey: ['services', clinicId],
    queryFn: async () => {
      const res = await fetch(`/api/services?clinicId=${clinicId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      return res.json() as Promise<any[]>
    },
    enabled: !!clinicId && open,
  })

  const createMutation = useMutation({
    mutationFn: async (data: { toothNo: string; serviceId: string; patientId: string; clinicId: string; notes: string; status: string }) => {
      const res = await fetch('/api/treatments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل إنشاء العلاج')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['treatments', patientId] })
      toast.success('تم إضافة العلاج بنجاح')
      onOpenChange(false)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; serviceId: string; notes: string; status: string }) => {
      const res = await fetch(`/api/treatments/${data.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'فشل تحديث العلاج')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['treatments', patientId] })
      toast.success('تم تحديث العلاج بنجاح')
      onOpenChange(false)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleSave = () => {
    if (!serviceId) {
      toast.error('الرجاء اختيار الخدمة')
      return
    }

    if (existingTreatment) {
      updateMutation.mutate({
        id: existingTreatment.id,
        serviceId,
        notes,
        status,
      })
    } else {
      createMutation.mutate({
        toothNo: String(toothNumber),
        serviceId,
        patientId,
        clinicId,
        notes,
        status,
      })
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            🦷 علاج سن #{toothNumber}
          </DialogTitle>
          <DialogDescription>
            {toothNames[toothNumber]} — أضف أو عدّل العلاج لهذا السن
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Tooth number (read-only) */}
          <div className="flex items-center gap-2">
            <Label className="w-24 shrink-0">رقم السن</Label>
            <Input value={toothNumber} readOnly className="bg-muted" />
          </div>

          {/* Service selector */}
          <div className="flex items-center gap-2">
            <Label className="w-24 shrink-0">الخدمة</Label>
            <Select value={serviceId} onValueChange={setServiceId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="اختر الخدمة..." />
              </SelectTrigger>
              <SelectContent>
                {services.map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} — {s.price} ر.س
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status selector */}
          <div className="flex items-center gap-2">
            <Label className="w-24 shrink-0">الحالة</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as TreatmentStatus)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <div className="flex items-center gap-2">
                      <Badge className={opt.color} variant="secondary">
                        {opt.label}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أضف ملاحظات حول العلاج..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            إلغاء
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !serviceId}>
            {isSaving && <Loader2 className="w-4 h-4 ml-1 animate-spin" />}
            {existingTreatment ? 'تحديث' : 'إضافة'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
