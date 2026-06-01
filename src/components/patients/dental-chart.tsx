'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

// Tooth status types
export type ToothStatus = 'healthy' | 'treated' | 'in_progress' | 'needs_attention' | 'scheduled'

export interface ToothData {
  number: number
  status: ToothStatus
  notes?: string
  treatmentName?: string
}

interface DentalChartProps {
  teeth: ToothData[]
  selectedTooth?: number | null
  onToothSelect?: (toothNumber: number) => void
  onToothDoubleClick?: (toothNumber: number) => void
  readOnly?: boolean
}

// Universal numbering: upper right 1-8, upper left 9-16, lower left 17-24, lower right 25-32
// In RTL (Arabic), we display right side first (which is the start for Arabic readers)
const UPPER_TEETH = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
const LOWER_TEETH = [32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17]

const statusColors: Record<ToothStatus, { bg: string; border: string; ring: string; text: string }> = {
  healthy: {
    bg: 'bg-white dark:bg-gray-800',
    border: 'border-gray-300 dark:border-gray-600',
    ring: 'ring-gray-400',
    text: 'text-gray-700 dark:text-gray-300',
  },
  treated: {
    bg: 'bg-emerald-50 dark:bg-emerald-900/40',
    border: 'border-emerald-400 dark:border-emerald-500',
    ring: 'ring-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  in_progress: {
    bg: 'bg-amber-50 dark:bg-amber-900/40',
    border: 'border-amber-400 dark:border-amber-500',
    ring: 'ring-amber-500',
    text: 'text-amber-700 dark:text-amber-300',
  },
  needs_attention: {
    bg: 'bg-red-50 dark:bg-red-900/40',
    border: 'border-red-400 dark:border-red-500',
    ring: 'ring-red-500',
    text: 'text-red-700 dark:text-red-300',
  },
  scheduled: {
    bg: 'bg-sky-50 dark:bg-sky-900/40',
    border: 'border-sky-400 dark:border-sky-500',
    ring: 'ring-sky-500',
    text: 'text-sky-700 dark:text-sky-300',
  },
}

const statusLabels: Record<ToothStatus, string> = {
  healthy: 'سليم',
  treated: 'تم علاجه',
  in_progress: 'قيد العلاج',
  needs_attention: 'يحتاج علاج',
  scheduled: 'مجدول',
}

const statusDotColors: Record<ToothStatus, string> = {
  healthy: 'bg-gray-300 dark:bg-gray-600',
  treated: 'bg-emerald-500',
  in_progress: 'bg-amber-500',
  needs_attention: 'bg-red-500',
  scheduled: 'bg-sky-500',
}

// Tooth names in Arabic (universal numbering)
const toothNames: Record<number, string> = {
  1: 'ضرس العقل العلوي الأيمن',
  2: 'الضرس الثاني العلوي الأيمن',
  3: 'الضرس الأول العلوي الأيمن',
  4: 'الضاحك الثاني العلوي الأيمن',
  5: 'الضاحك الأول العلوي الأيمن',
  6: 'الناب العلوي الأيمن',
  7: 'الجانبية العلوية اليمنى',
  8: 'القاطعة الجانبية العلوية اليمنى',
  9: 'القاطعة الوسطية العلوية اليسرى',
  10: 'القاطعة الجانبية العلوية اليسرى',
  11: 'الناب العلوي الأيسر',
  12: 'الضاحك الأول العلوي الأيسر',
  13: 'الضاحك الثاني العلوي الأيسر',
  14: 'الضرس الأول العلوي الأيسر',
  15: 'الضرس الثاني العلوي الأيسر',
  16: 'ضرس العقل العلوي الأيسر',
  17: 'ضرس العقل السفلي الأيسر',
  18: 'الضرس الثاني السفلي الأيسر',
  19: 'الضرس الأول السفلي الأيسر',
  20: 'الضاحك الثاني السفلي الأيسر',
  21: 'الضاحك الأول السفلي الأيسر',
  22: 'الناب السفلي الأيسر',
  23: 'الجانبية السفلية اليسرى',
  24: 'القاطعة الجانبية السفلية اليسرى',
  25: 'القاطعة الوسطية السفلية اليمنى',
  26: 'القاطعة الجانبية السفلية اليمنى',
  27: 'الناب السفلي الأيمن',
  28: 'الضاحك الأول السفلي الأيمن',
  29: 'الضاحك الثاني السفلي الأيمن',
  30: 'الضرس الأول السفلي الأيمن',
  31: 'الضرس الثاني السفلي الأيمن',
  32: 'ضرس العقل السفلي الأيمن',
}

function ToothItem({
  toothNumber,
  data,
  isSelected,
  onSelect,
  onDoubleClick,
  readOnly,
}: {
  toothNumber: number
  data: ToothData | undefined
  isSelected: boolean
  onSelect: (n: number) => void
  onDoubleClick: (n: number) => void
  readOnly?: boolean
}) {
  const status = data?.status || 'healthy'
  const colors = statusColors[status]
  const isUpper = toothNumber <= 16

  const tooltipContent = (
    <div className="text-right space-y-1">
      <p className="font-semibold">سن #{toothNumber}</p>
      <p className="text-xs opacity-90">{toothNames[toothNumber]}</p>
      <div className="flex items-center gap-1.5">
        <span className={cn('w-2 h-2 rounded-full', statusDotColors[status])} />
        <span className="text-xs">{statusLabels[status]}</span>
      </div>
      {data?.treatmentName && (
        <p className="text-xs opacity-80">العلاج: {data.treatmentName}</p>
      )}
      {data?.notes && (
        <p className="text-xs opacity-80">ملاحظات: {data.notes}</p>
      )}
    </div>
  )

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          disabled={readOnly}
          onClick={() => onSelect(toothNumber)}
          onDoubleClick={() => onDoubleClick(toothNumber)}
          className={cn(
            'group relative flex flex-col items-center justify-center transition-all duration-200',
            'w-full aspect-[3/4] rounded-lg border-2 cursor-pointer',
            'hover:scale-110 hover:shadow-md active:scale-95',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
            colors.bg,
            colors.border,
            isSelected && ['ring-2 ring-offset-2', colors.ring],
            readOnly && 'cursor-default hover:scale-100 hover:shadow-none'
          )}
        >
          {/* Tooth crown shape */}
          <div
            className={cn(
              'w-[80%] h-[45%] rounded-t-[40%] rounded-b-[10%] transition-colors duration-200',
              isUpper
                ? 'mt-1'
                : 'order-2 mb-1 rotate-180',
              status === 'healthy' && 'bg-gray-100 dark:bg-gray-700',
              status === 'treated' && 'bg-emerald-200 dark:bg-emerald-800/60',
              status === 'in_progress' && 'bg-amber-200 dark:bg-amber-800/60',
              status === 'needs_attention' && 'bg-red-200 dark:bg-red-800/60',
              status === 'scheduled' && 'bg-sky-200 dark:bg-sky-800/60'
            )}
          />
          {/* Tooth root shape */}
          <div
            className={cn(
              'w-[50%] h-[25%] rounded-b-[50%] transition-colors duration-200',
              isUpper
                ? 'order-2 mb-1'
                : 'mt-1 rotate-180',
              status === 'healthy' && 'bg-gray-200 dark:bg-gray-700/60',
              status === 'treated' && 'bg-emerald-300/60 dark:bg-emerald-900/40',
              status === 'in_progress' && 'bg-amber-300/60 dark:bg-amber-900/40',
              status === 'needs_attention' && 'bg-red-300/60 dark:bg-red-900/40',
              status === 'scheduled' && 'bg-sky-300/60 dark:bg-sky-900/40'
            )}
          />
          {/* Tooth number */}
          <span
            className={cn(
              'absolute inset-0 flex items-center justify-center text-[10px] sm:text-xs font-bold pointer-events-none z-10',
              colors.text
            )}
          >
            {toothNumber}
          </span>
          {/* Status dot indicator */}
          {status !== 'healthy' && (
            <span
              className={cn(
                'absolute top-0.5 left-0.5 w-2 h-2 rounded-full',
                statusDotColors[status]
              )}
            />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[200px]">
        {tooltipContent}
      </TooltipContent>
    </Tooltip>
  )
}

export function DentalChart({
  teeth,
  selectedTooth,
  onToothSelect,
  onToothDoubleClick,
  readOnly,
}: DentalChartProps) {
  const [internalSelected, setInternalSelected] = useState<number | null>(null)
  const activeSelected = selectedTooth ?? internalSelected

  const teethMap = new Map(teeth.map((t) => [t.number, t]))

  const handleSelect = (n: number) => {
    if (readOnly) return
    setInternalSelected(n)
    onToothSelect?.(n)
  }

  const handleDoubleClick = (n: number) => {
    if (readOnly) return
    onToothDoubleClick?.(n)
  }

  return (
    <div className="space-y-4">
      {/* Chart */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border shadow-sm p-3 sm:p-6 select-none">
        {/* Upper Jaw Label */}
        <div className="text-center mb-2">
          <span className="text-xs font-medium text-muted-foreground">الفك العلوي</span>
        </div>

        {/* Right/Left labels for upper */}
        <div className="flex justify-between text-[10px] text-muted-foreground mb-1 px-1">
          <span>يمين</span>
          <span>يسار</span>
        </div>

        {/* Upper teeth grid */}
        <div className="grid gap-0.5 sm:gap-1 mb-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
          {UPPER_TEETH.map((n) => (
            <ToothItem
              key={n}
              toothNumber={n}
              data={teethMap.get(n)}
              isSelected={activeSelected === n}
              onSelect={handleSelect}
              onDoubleClick={handleDoubleClick}
              readOnly={readOnly}
            />
          ))}
        </div>

        {/* Gum line divider */}
        <div className="relative my-2 sm:my-3">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t-2 border-dashed border-pink-300 dark:border-pink-700" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white dark:bg-gray-900 px-2 text-[10px] text-pink-500 dark:text-pink-400 font-medium">
              خط اللثة
            </span>
          </div>
        </div>

        {/* Lower teeth grid */}
        <div className="grid gap-0.5 sm:gap-1 mt-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
          {LOWER_TEETH.map((n) => (
            <ToothItem
              key={n}
              toothNumber={n}
              data={teethMap.get(n)}
              isSelected={activeSelected === n}
              onSelect={handleSelect}
              onDoubleClick={handleDoubleClick}
              readOnly={readOnly}
            />
          ))}
        </div>

        {/* Right/Left labels for lower */}
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1 px-1">
          <span>يمين</span>
          <span>يسار</span>
        </div>

        {/* Lower Jaw Label */}
        <div className="text-center mt-2">
          <span className="text-xs font-medium text-muted-foreground">الفك السفلي</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-gray-200 dark:bg-gray-700 border border-gray-300 dark:border-gray-600" />
          <span className="text-muted-foreground">سليم</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-emerald-200 dark:bg-emerald-800/60 border border-emerald-400" />
          <span className="text-muted-foreground">تم علاجه</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-amber-200 dark:bg-amber-800/60 border border-amber-400" />
          <span className="text-muted-foreground">قيد العلاج</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-red-200 dark:bg-red-800/60 border border-red-400" />
          <span className="text-muted-foreground">يحتاج علاج</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-sky-200 dark:bg-sky-800/60 border border-sky-400" />
          <span className="text-muted-foreground">مجدول</span>
        </div>
      </div>
    </div>
  )
}
