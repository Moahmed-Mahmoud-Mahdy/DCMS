'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Download, Loader2 } from 'lucide-react'
import { exportToCSV } from '@/lib/export-utils'

interface ExportButtonProps {
  data: Record<string, any>[]
  filename: string
  columns?: { key: string; label: string }[]
  disabled?: boolean
}

export function ExportButton({ data, filename, columns, disabled }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = () => {
    if (!data || data.length === 0) return
    setIsExporting(true)
    // Small delay to show loading state
    setTimeout(() => {
      try {
        exportToCSV(data, filename, columns)
      } catch {
        // Silently handle export errors
      } finally {
        setIsExporting(false)
      }
    }, 300)
  }

  return (
    <Button
      variant="outline"
      className="gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-900/30"
      onClick={handleExport}
      disabled={disabled || isExporting || !data || data.length === 0}
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Download className="w-4 h-4" />
      )}
      تصدير CSV
    </Button>
  )
}
