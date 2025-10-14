/**
 * ES: Exporta a CSV un arreglo de dispositivos (listado filtrado).
 * EN: Exports current filtered device list to CSV.
 */
import type { Device } from '@/store/api'

export function devicesToCsv(devs: Device[]) {
  const headers = ['id','name','type','online','reading','state','building','floor']
  const rows = devs.map(d => [
    d.id,
    quote(d.name),
    d.type,
    d.online ? '1' : '0',
    d.reading ?? '',
    typeof d.state === 'boolean' ? (d.state ? '1' : '0') : '',
    d.building ?? '',
    d.floor ?? ''
  ])
  const all = [headers, ...rows].map(r => r.join(',')).join('\n')
  return all
}

function quote(s?: string) {
  if (!s && s !== '') return ''
  const safe = String(s).replaceAll('"', '""')
  return `"${safe}"`
}

export function downloadCsv(name: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name.endsWith('.csv') ? name : `${name}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
