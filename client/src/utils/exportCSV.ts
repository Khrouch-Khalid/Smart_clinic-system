function escapeCell(value: unknown): string {
  const str = String(value ?? '')
  // Wrap in quotes and escape internal quotes
  return `"${str.replace(/"/g, '""')}"`
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const BOM = '﻿' // UTF-8 BOM — makes Excel open Arabic/accented text correctly
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map(row => row.map(escapeCell).join(',')),
  ]
  const blob = new Blob([BOM + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `${filename}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
