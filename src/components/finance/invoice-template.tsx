'use client'

import { Separator } from '@/components/ui/separator'
import {
  Sparkles,
  Phone,
  QrCode,
  Clock,
  MapPin,
} from 'lucide-react'

// ==========================================
// Types
// ==========================================

interface InvoiceTemplateProps {
  // Payment info
  receiptNumber: string
  amount: number
  paid: number
  remaining: number
  method: string
  methodLabel: string
  status: string
  statusLabel: string
  statusClassName: string
  notes?: string
  date: string

  // Patient info
  patientName: string
  patientPhone?: string

  // Clinic info
  clinicName: string
  clinicNameEn?: string
  clinicPhone?: string
  clinicAddress?: string
}

// ==========================================
// Invoice Template Component
// ==========================================

export function InvoiceTemplate({
  receiptNumber,
  amount,
  paid,
  remaining,
  methodLabel,
  statusLabel,
  statusClassName,
  notes,
  date,
  patientName,
  patientPhone,
  clinicName,
  clinicNameEn,
  clinicPhone,
  clinicAddress,
}: InvoiceTemplateProps) {
  return (
    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
      {/* Header with gradient */}
      <div className="bg-gradient-to-l from-emerald-500 to-teal-600 p-5 text-white text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold">{clinicName}</h3>
        </div>
        <p className="text-sm text-white/80">{clinicNameEn || 'Dental Clinic'}</p>
        {clinicPhone && (
          <div className="flex items-center justify-center gap-1.5 mt-2 text-white/70 text-xs">
            <Phone className="w-3 h-3" />
            <span dir="ltr">{clinicPhone}</span>
          </div>
        )}
        {clinicAddress && (
          <div className="flex items-center justify-center gap-1.5 mt-1 text-white/70 text-xs">
            <MapPin className="w-3 h-3" />
            <span>{clinicAddress}</span>
          </div>
        )}
      </div>

      {/* Receipt Title */}
      <div className="bg-emerald-50 dark:bg-emerald-950/30 py-3 text-center border-b border-dashed border-gray-200 dark:border-gray-700">
        <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">إيصال دفع</p>
        <p className="text-xs text-muted-foreground mt-0.5">{receiptNumber}</p>
      </div>

      {/* Receipt Body */}
      <div className="p-5 space-y-3">
        {/* Patient Info */}
        <div className="flex items-center justify-between py-1.5">
          <span className="text-sm text-muted-foreground">المريض</span>
          <span className="text-sm font-semibold">{patientName}</span>
        </div>

        {patientPhone && (
          <div className="flex items-center justify-between py-1.5">
            <span className="text-sm text-muted-foreground">هاتف المريض</span>
            <span className="text-sm font-medium" dir="ltr">{patientPhone}</span>
          </div>
        )}

        {/* Date */}
        <div className="flex items-center justify-between py-1.5">
          <span className="text-sm text-muted-foreground">التاريخ</span>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-sm font-medium">{date}</span>
          </div>
        </div>

        <Separator />

        {/* Payment Amounts - highlighted box */}
        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/30 rounded-lg p-4 space-y-2.5">
          <div className="flex items-center justify-between py-0.5">
            <span className="text-sm text-muted-foreground">المبلغ الإجمالي</span>
            <span className="text-sm font-bold">{amount.toLocaleString()} ر.س</span>
          </div>
          <div className="flex items-center justify-between py-0.5">
            <span className="text-sm text-muted-foreground">المدفوع</span>
            <span className="text-sm font-bold text-green-600 dark:text-green-400">{paid.toLocaleString()} ر.س</span>
          </div>
          <div className="flex items-center justify-between py-0.5 border-t border-emerald-200/50 dark:border-emerald-800/20 pt-2">
            <span className="text-sm text-muted-foreground">المتبقي</span>
            <span className="text-sm font-bold text-red-600 dark:text-red-400">{remaining.toLocaleString()} ر.س</span>
          </div>
        </div>

        <Separator />

        {/* Payment Method */}
        <div className="flex items-center justify-between py-1.5">
          <span className="text-sm text-muted-foreground">طريقة الدفع</span>
          <span className="text-sm font-semibold">{methodLabel}</span>
        </div>

        {/* Status */}
        <div className="flex items-center justify-between py-1.5">
          <span className="text-sm text-muted-foreground">الحالة</span>
          <span className={`inline-block text-xs px-3 py-1 rounded-full font-medium border ${statusClassName}`}>
            {statusLabel}
          </span>
        </div>

        {/* Notes */}
        {notes && (
          <>
            <Separator />
            <div className="py-1.5">
              <span className="text-sm text-muted-foreground">ملاحظات</span>
              <p className="text-sm mt-1 bg-muted/30 p-2 rounded">{notes}</p>
            </div>
          </>
        )}
      </div>

      {/* QR Code Placeholder & Footer */}
      <div className="border-t border-dashed border-gray-200 dark:border-gray-700 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">شكراً لزيارتكم</p>
            {clinicPhone && (
              <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                <Phone className="w-3 h-3" />
                <span dir="ltr">{clinicPhone}</span>
              </div>
            )}
            {clinicAddress && (
              <div className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground">
                <MapPin className="w-3 h-3" />
                <span>{clinicAddress}</span>
              </div>
            )}
          </div>
          {/* QR Code Placeholder */}
          <div className="w-16 h-16 border-2 border-gray-300 dark:border-gray-600 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <QrCode className="w-7 h-7 text-gray-400 mx-auto" />
              <span className="text-[8px] text-gray-400">رمز QR</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
