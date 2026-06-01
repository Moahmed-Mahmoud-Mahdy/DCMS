// ==========================================
// PDF Invoice Generator
// Uses hidden iframe approach with window.print() for PDF generation
// ==========================================

interface InvoiceData {
  // Payment info
  receiptNumber: string
  amount: number
  paid: number
  remaining: number
  method: string
  methodLabel: string
  status: string
  statusLabel: string
  statusColor: string
  notes?: string
  date: string
  createdAt: string

  // Patient info
  patientName: string
  patientPhone?: string

  // Clinic info
  clinicName: string
  clinicNameEn?: string
  clinicPhone?: string
  clinicAddress?: string
}

/**
 * Generates a PDF invoice by creating a hidden iframe with styled invoice template,
 * then triggers the browser's print functionality on that iframe.
 */
export function generateInvoicePDF(invoice: InvoiceData): void {
  const html = buildInvoiceHTML(invoice)

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = 'none'
  iframe.style.opacity = '0'
  iframe.style.pointerEvents = 'none'

  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    return
  }

  doc.open()
  doc.write(html)
  doc.close()

  // Wait for content to render then print
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } catch {
      // Fallback: open in new window
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        printWindow.document.write(html)
        printWindow.document.close()
        setTimeout(() => printWindow.print(), 500)
      }
    }
    // Clean up iframe after a delay
    setTimeout(() => {
      try {
        document.body.removeChild(iframe)
      } catch {
        // Already removed
      }
    }, 2000)
  }, 600)
}

/**
 * Download invoice as an HTML file that can be opened and printed as PDF
 */
export function downloadInvoiceHTML(invoice: InvoiceData): void {
  const html = buildInvoiceHTML(invoice)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `invoice-${invoice.receiptNumber}.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function buildInvoiceHTML(invoice: InvoiceData): string {
  const statusBgColors: Record<string, string> = {
    PENDING: '#fef3c7',
    PARTIAL: '#dbeafe',
    PAID: '#dcfce7',
    REFUNDED: '#fee2e2',
  }
  const statusTextColors: Record<string, string> = {
    PENDING: '#92400e',
    PARTIAL: '#1e40af',
    PAID: '#166534',
    REFUNDED: '#991b1b',
  }

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>إيصال ${invoice.receiptNumber}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');

    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: 'Tajawal', 'Segoe UI', Tahoma, sans-serif;
      direction: rtl;
      background: #f8fafc;
      color: #1e293b;
      padding: 20px;
    }

    .invoice-container {
      max-width: 420px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.08);
    }

    .invoice-header {
      background: linear-gradient(135deg, #059669, #0d9488);
      padding: 24px 20px;
      text-align: center;
      color: white;
    }

    .invoice-header .logo-circle {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(255,255,255,0.2);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
      font-size: 24px;
    }

    .invoice-header h1 {
      font-size: 20px;
      font-weight: 800;
      margin-bottom: 4px;
    }

    .invoice-header .subtitle {
      font-size: 13px;
      opacity: 0.8;
    }

    .invoice-title-bar {
      background: #ecfdf5;
      padding: 10px 20px;
      text-align: center;
      border-bottom: 2px dashed #d1d5db;
    }

    .invoice-title-bar h2 {
      font-size: 15px;
      font-weight: 700;
      color: #059669;
    }

    .invoice-title-bar .receipt-no {
      font-size: 11px;
      color: #6b7280;
      margin-top: 2px;
    }

    .invoice-body {
      padding: 20px;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
    }

    .info-row .label {
      font-size: 13px;
      color: #6b7280;
    }

    .info-row .value {
      font-size: 13px;
      font-weight: 600;
      color: #1e293b;
    }

    .divider {
      border: none;
      border-top: 1px dashed #d1d5db;
      margin: 10px 0;
    }

    .amount-highlight {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 8px;
      padding: 12px 16px;
      margin: 8px 0;
    }

    .amount-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 0;
    }

    .amount-row.total {
      border-top: 2px solid #059669;
      padding-top: 10px;
      margin-top: 6px;
    }

    .amount-row .label {
      font-size: 13px;
      color: #6b7280;
    }

    .amount-row .value {
      font-size: 15px;
      font-weight: 700;
    }

    .amount-row.paid .value { color: #059669; }
    .amount-row.remaining .value { color: #dc2626; }
    .amount-row.total .value { color: #059669; font-size: 18px; }

    .status-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 999px;
      background: ${statusBgColors[invoice.status] || '#f3f4f6'};
      color: ${statusTextColors[invoice.status] || '#374151'};
    }

    .invoice-footer {
      border-top: 2px dashed #d1d5db;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .invoice-footer .thank-you {
      font-size: 14px;
      font-weight: 700;
      color: #059669;
    }

    .invoice-footer .contact {
      font-size: 11px;
      color: #6b7280;
      margin-top: 4px;
    }

    .qr-placeholder {
      width: 56px;
      height: 56px;
      border: 2px solid #d1d5db;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #9ca3af;
      font-size: 10px;
      text-align: center;
    }

    .clinic-info {
      font-size: 11px;
      color: #9ca3af;
      text-align: center;
      margin-top: 16px;
    }

    @media print {
      body {
        background: white;
        padding: 0;
      }
      .invoice-container {
        box-shadow: none;
        border-radius: 0;
        max-width: 100%;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <div class="invoice-header">
      <div class="logo-circle">🦷</div>
      <h1>${invoice.clinicName}</h1>
      <div class="subtitle">${invoice.clinicNameEn || 'Dental Clinic'}</div>
    </div>

    <div class="invoice-title-bar">
      <h2>إيصال دفع</h2>
      <div class="receipt-no">${invoice.receiptNumber}</div>
    </div>

    <div class="invoice-body">
      <div class="info-row">
        <span class="label">المريض</span>
        <span class="value">${invoice.patientName}</span>
      </div>
      ${invoice.patientPhone ? `
      <div class="info-row">
        <span class="label">هاتف المريض</span>
        <span class="value" dir="ltr">${invoice.patientPhone}</span>
      </div>
      ` : ''}
      <div class="info-row">
        <span class="label">التاريخ</span>
        <span class="value">${invoice.date}</span>
      </div>
      <div class="info-row">
        <span class="label">طريقة الدفع</span>
        <span class="value">${invoice.methodLabel}</span>
      </div>
      <div class="info-row">
        <span class="label">الحالة</span>
        <span class="status-badge">${invoice.statusLabel}</span>
      </div>

      <hr class="divider" />

      <div class="amount-highlight">
        <div class="amount-row">
          <span class="label">المبلغ الإجمالي</span>
          <span class="value">${invoice.amount.toLocaleString()} ج.م</span>
        </div>
        <div class="amount-row paid">
          <span class="label">المدفوع</span>
          <span class="value">${invoice.paid.toLocaleString()} ج.م</span>
        </div>
        <div class="amount-row remaining">
          <span class="label">المتبقي</span>
          <span class="value">${invoice.remaining.toLocaleString()} ج.م</span>
        </div>
      </div>

      ${invoice.notes ? `
      <hr class="divider" />
      <div class="info-row" style="align-items: flex-start;">
        <span class="label">ملاحظات</span>
        <span class="value" style="max-width: 60%; text-align: left;">${invoice.notes}</span>
      </div>
      ` : ''}
    </div>

    <div class="invoice-footer">
      <div>
        <div class="thank-you">شكراً لزيارتكم</div>
        <div class="contact">${invoice.clinicPhone || '+966 50 000 0000'}</div>
        ${invoice.clinicAddress ? `<div class="contact">${invoice.clinicAddress}</div>` : ''}
      </div>
      <div class="qr-placeholder">
        QR<br/>رمز
      </div>
    </div>
  </div>

  <div class="clinic-info">
    تم إنشاء هذا الإيصال إلكترونياً • ${new Date().toLocaleDateString('ar-SA')}
  </div>
</body>
</html>`
}
