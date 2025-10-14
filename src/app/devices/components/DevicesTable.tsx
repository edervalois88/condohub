'use client'
/**
 * DevicesTable
 * ------------
 * ES: Tabla accesible con ordenamiento por columnas y paginación controlada.
 * EN: Accessible table with sortable columns and controlled pagination.
 */

import { useMemo } from 'react'
import type { Device } from '@/store/api'
import { paginate, sortDevices, type SortDir, type SortKey } from '../utils'

type Props = {
  data: Device[]                 // dataset filtrado
  page: number                   // página actual (1-based)
  pageSize: number               // tamaño de página
  onPageChange: (p: number) => void
  sortKey: SortKey
  sortDir: SortDir
  onSort: (k: SortKey) => void
  onToggle: (d: Device) => void
}

const headers: { key: SortKey; label: string }[] = [
  { key: 'name',     label: 'Name' },
  { key: 'type',     label: 'Type' },
  { key: 'online',   label: 'Status' },
  { key: 'reading',  label: 'Reading (°C)' },
  { key: 'building', label: 'Building' },
  { key: 'floor',    label: 'Floor' },
]

export default function DevicesTable({
  data, page, pageSize, onPageChange, sortKey, sortDir, onSort, onToggle,
}: Props) {
  // ES: Orden y paginación con memo.
  // EN: Memoized sort and pagination.
  const { slice, totalPages } = useMemo(() => {
    const sorted = sortDevices(data, sortKey, sortDir)
    return paginate(sorted, page, pageSize)
  }, [data, sortKey, sortDir, page, pageSize])

  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left border-b border-black/5 dark:border-white/10">
            {headers.map(h => {
              const active = h.key === sortKey
              const arrow = active ? (sortDir === 'asc' ? '▲' : '▼') : '↕'
              return (
                <th key={h.key} className="py-2 pr-3">
                  <button
                    className="hover:underline"
                    onClick={() => onSort(h.key)}
                    aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    title={`Sort by ${h.label}`}
                  >
                    {h.label} <span className="opacity-60">{arrow}</span>
                  </button>
                </th>
              )
            })}
            <th className="py-2">Actions</th>
          </tr>
        </thead>

        <tbody>
          {slice.map((d) => (
            <tr key={d.id} className="border-b border-black/5 dark:border-white/10">
              <td className="py-2 pr-3 font-medium">{d.name}</td>
              <td className="py-2 pr-3 capitalize">{d.type}</td>
              <td className="py-2 pr-3">
                <span className={`text-xs px-2 py-0.5 rounded ${
                  d.online ? 'bg-green-500/15 text-green-600' : 'bg-red-500/15 text-red-600'
                }`}>
                  {d.online ? 'Online' : 'Offline'}
                </span>
              </td>
              <td className="py-2 pr-3">{typeof d.reading === 'number' ? d.reading.toFixed(1) : '-'}</td>
              <td className="py-2 pr-3">{d.building ?? '-'}</td>
              <td className="py-2 pr-3">{d.floor ?? '-'}</td>
              <td className="py-2">
                {'state' in d ? (
                  <button
                    className="btn btn-outline"
                    onClick={() => onToggle(d)}
                    disabled={!d.online}
                  >
                    {d.state ? 'Turn Off' : 'Turn On'}
                  </button>
                ) : (
                  <span className="opacity-50">—</span>
                )}
              </td>
            </tr>
          ))}
          {slice.length === 0 && (
            <tr>
              <td colSpan={headers.length + 1} className="py-6 text-center opacity-70">
                No results
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Paginación */}
      <div className="mt-3 flex items-center justify-end gap-2">
        <button className="btn btn-outline" onClick={() => onPageChange(1)} disabled={page <= 1}>{'⏮'}</button>
        <button className="btn btn-outline" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>{'‹ Prev'}</button>
        <span className="text-xs opacity-80">Page {page} / {totalPages}</span>
        <button className="btn btn-outline" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>{'Next ›'}</button>
        <button className="btn btn-outline" onClick={() => onPageChange(totalPages)} disabled={page >= totalPages}>{'⏭'}</button>
      </div>
    </div>
  )
}
