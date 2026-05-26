/**
 * CSV Export Utility for DCMS
 * Handles Arabic text with UTF-8 BOM for Excel compatibility
 */

export function exportToCSV(
  data: Record<string, any>[],
  filename: string,
  columns?: { key: string; label: string }[]
) {
  if (!data || data.length === 0) return

  // Determine columns
  const cols = columns || Object.keys(data[0]).map((key) => ({ key, label: key }))

  // Build CSV content
  const header = cols.map((col) => `"${col.label}"`).join(',')
  const rows = data.map((row) =>
    cols
      .map((col) => {
        const value = getNestedValue(row, col.key)
        const formatted = formatValue(value)
        return `"${formatted}"`
      })
      .join(',')
  )

  // Add UTF-8 BOM for Arabic Excel compatibility
  const BOM = '\uFEFF'
  const csvContent = BOM + header + '\n' + rows.join('\n')

  // Create blob and trigger download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function getNestedValue(obj: Record<string, any>, path: string): any {
  return path.split('.').reduce((current, key) => {
    if (current === null || current === undefined) return ''
    return current[key]
  }, obj)
}

function formatValue(value: any): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') {
    // Convert nested objects to JSON string
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
  if (typeof value === 'boolean') return value ? 'نعم' : 'لا'
  // Escape double quotes
  return String(value).replace(/"/g, '""')
}
