/**
 * ES: Utilidades para KPIs y búsqueda/filtrado.
 * EN: Utilities for KPIs and search/filter logic.
 */

import type { Device } from '@/store/api'

export type Filters = {
  q: string            // search query
  type: 'all' | 'sensor' | 'light' | 'lock'
  status: 'all' | 'online' | 'offline'
}

/** ES: Aplica filtros y búsqueda (case-insensitive).
 *  EN: Applies filters and case-insensitive search. */
export function filterDevices(devs: Device[], f: Filters): Device[] {
  const q = f.q.trim().toLowerCase()
  return devs.filter(d => {
    if (f.type !== 'all' && d.type !== f.type) return false
    if (f.status === 'online' && !d.online) return false
    if (f.status === 'offline' && d.online) return false
    if (q) {
      const haystack = `${d.name} ${d.id} ${d.building ?? ''} ${d.floor ?? ''}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}

/** ES: Calcula KPIs básicos; defensivo ante listas vacías.
 *  EN: Computes basic KPIs; defensive with empty lists. */
export function computeKpis(devs: Device[]) {
  const total = devs.length
  const online = devs.filter(d => d.online).length
  const sensors = devs.filter(d => d.type === 'sensor' && typeof d.reading === 'number')
  const avgTemp = sensors.length
    ? (sensors.reduce((s, d) => s + (d.reading || 0), 0) / sensors.length)
    : null
  return { total, online, avgTemp }
}

/**
 * ES: Helpers de ordenamiento y paginación para la tabla.
 * EN: Sorting and pagination helpers for the table.
 */

export type SortKey = 'name' | 'type' | 'online' | 'reading' | 'building' | 'floor'
export type SortDir = 'asc' | 'desc'

export function sortDevices(devs: Device[], key: SortKey, dir: SortDir): Device[] {
  const m = dir === 'asc' ? 1 : -1
  return [...devs].sort((a, b) => {
    const va = (a as any)[key]
    const vb = (b as any)[key]
    // normalize booleans and undefined
    const A = va === undefined || va === null ? '' : va
    const B = vb === undefined || vb === null ? '' : vb
    if (A < B) return -1 * m
    if (A > B) return 1 * m
    return 0
  })
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize
  const end = start + pageSize
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  return { slice: items.slice(start, end), totalPages }
}