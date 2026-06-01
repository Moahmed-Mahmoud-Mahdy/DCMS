'use client'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Phone, QrCode, Calendar, Hash, User, Building2 } from 'lucide-react'

// ==========================================
// Types
// ==========================================

interface PatientCardProps {
  patient: {
    id: string
    name: string
    phone: string
    email?: string
    dateOfBirth?: string
    gender?: string
    createdAt: string
  }
  clinic?: {
    name: string
    nameEn?: string
    phone?: string
    address?: string
  }
  onPrint?: () => void
}

// ==========================================
// Patient Card Print Component
// ==========================================

export function PatientCardPrint({ patient, clinic, onPrint }: PatientCardProps) {
  const patientIdShort = patient.id?.slice(-6).toUpperCase() || '000000'
  const registrationDate = patient.createdAt
    ? new Date(patient.createdAt).toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '-'

  const handlePrint = () => {
    if (onPrint) {
      onPrint()
      return
    }
    // Default print behavior
    const printContent = document.getElementById('patient-print-card')
    if (!printContent) return

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>بطاقة المريض - ${patient.name}</title>
        <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Tajawal', sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            background: #f0f0f0;
          }
          .card-container {
            width: 340px;
            background: white;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
          }
          .card-header {
            background: linear-gradient(135deg, #10b981, #059669);
            padding: 20px;
            text-align: center;
            color: white;
          }
          .card-header .clinic-name {
            font-size: 16px;
            font-weight: 700;
            margin-bottom: 2px;
          }
          .card-header .clinic-name-en {
            font-size: 11px;
            opacity: 0.8;
            direction: ltr;
          }
          .card-body {
            padding: 20px;
          }
          .patient-name {
            font-size: 22px;
            font-weight: 800;
            color: #1f2937;
            text-align: center;
            margin-bottom: 16px;
          }
          .info-row {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 0;
            border-bottom: 1px dashed #e5e7eb;
          }
          .info-row:last-child {
            border-bottom: none;
          }
          .info-icon {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            background: #ecfdf5;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .info-label {
            font-size: 10px;
            color: #9ca3af;
          }
          .info-value {
            font-size: 13px;
            font-weight: 600;
            color: #374151;
          }
          .qr-section {
            display: flex;
            justify-content: center;
            margin-top: 16px;
            padding-top: 16px;
            border-top: 2px solid #e5e7eb;
          }
          .qr-placeholder {
            width: 80px;
            height: 80px;
            border: 2px dashed #d1d5db;
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
          }
          .qr-placeholder svg {
            width: 32px;
            height: 32px;
            color: #9ca3af;
          }
          .qr-placeholder span {
            font-size: 10px;
            color: #9ca3af;
            font-weight: 600;
          }
          .card-footer {
            background: #f9fafb;
            padding: 10px 20px;
            text-align: center;
          }
          .card-footer span {
            font-size: 9px;
            color: #9ca3af;
          }
          @media print {
            body { background: white; }
            .card-container { box-shadow: none; border: 1px solid #e5e7eb; }
          }
        </style>
      </head>
      <body>
        ${printContent.innerHTML}
        <script>window.print(); window.close();</script>
      </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div className="space-y-4">
      {/* Preview Card */}
      <div id="patient-print-card">
        <div className="w-[340px] mx-auto bg-white rounded-2xl overflow-hidden shadow-lg border border-gray-100">
          {/* Header with clinic name */}
          <div className="bg-gradient-to-bl from-emerald-500 to-emerald-600 px-5 py-4 text-center text-white">
            <div className="flex items-center justify-center gap-2 mb-0.5">
              <Building2 className="w-4 h-4" />
              <span className="text-sm font-bold">{clinic?.name || 'عيادة الأسنان'}</span>
            </div>
            {clinic?.nameEn && (
              <p className="text-[10px] opacity-80" dir="ltr">{clinic.nameEn}</p>
            )}
          </div>

          {/* Patient Info */}
          <div className="px-5 py-4">
            {/* Patient Name - large and bold */}
            <h3 className="text-xl font-extrabold text-gray-800 text-center mb-4">
              {patient.name}
            </h3>

            {/* Info Rows */}
            <div className="space-y-0">
              {/* Patient ID */}
              <div className="flex items-center gap-2.5 py-2 border-b border-dashed border-gray-200">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                  <Hash className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400">رقم المريض</p>
                  <p className="text-xs font-semibold text-gray-700">{patientIdShort}</p>
                </div>
              </div>

              {/* Phone */}
              <div className="flex items-center gap-2.5 py-2 border-b border-dashed border-gray-200">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400">الهاتف</p>
                  <p className="text-xs font-semibold text-gray-700" dir="ltr">{patient.phone}</p>
                </div>
              </div>

              {/* Registration Date */}
              <div className="flex items-center gap-2.5 py-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400">تاريخ التسجيل</p>
                  <p className="text-xs font-semibold text-gray-700">{registrationDate}</p>
                </div>
              </div>
            </div>

            {/* QR Code Placeholder */}
            <div className="flex justify-center mt-4 pt-4 border-t-2 border-gray-200">
              <div className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center gap-1">
                <QrCode className="w-8 h-8 text-gray-400" />
                <span className="text-[9px] text-gray-400 font-semibold">QR</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-5 py-2.5 text-center">
            <span className="text-[8px] text-gray-400">
              {clinic?.name || 'عيادة الأسنان'} • بطاقة المريض
            </span>
          </div>
        </div>
      </div>

      {/* Print Button */}
      <div className="flex justify-center">
        <Button
          onClick={handlePrint}
          className="bg-emerald-600 hover:bg-emerald-700 gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 6 2 18 2 18 9" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect width="12" height="8" x="6" y="14" />
          </svg>
          طباعة البطاقة
        </Button>
      </div>

      {/* Print-only CSS */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #patient-print-card,
          #patient-print-card * {
            visibility: visible;
          }
          #patient-print-card {
            position: absolute;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
          }
        }
      `}</style>
    </div>
  )
}
