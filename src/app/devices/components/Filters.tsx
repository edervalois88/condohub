'use client'
/**
 * ES: Controles de filtro y búsqueda con “debounce” para no recalcular de más.
 * EN: Filter & search controls with debounce to avoid excessive recalcs.
 */
import { useEffect, useState } from 'react'
import type { Filters } from '../utils'

export default function FiltersBar(props: {
  value: Filters
  onChange: (next: Filters) => void
}) {
  const { value, onChange } = props
  const [q, setQ] = useState(value.q)

  // ES: “Debounce” de 300ms para la caja de búsqueda.
  // EN: 300ms debounce for the search box.
  useEffect(() => {
    const t = setTimeout(() => onChange({ ...value, q }), 300)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="card flex flex-col sm:flex-row gap-3 sm:items-center">
      <input
        className="input"
        placeholder="Search by name/id/building…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <select
        className="input sm:max-w-[160px]"
        value={value.type}
        onChange={(e) => onChange({ ...value, type: e.target.value as Filters['type'] })}
      >
        <option value="all">All types</option>
        <option value="sensor">Sensor</option>
        <option value="light">Light</option>
        <option value="lock">Lock</option>
      </select>

      <select
        className="input sm:max-w-[160px]"
        value={value.status}
        onChange={(e) => onChange({ ...value, status: e.target.value as Filters['status'] })}
      >
        <option value="all">All statuses</option>
        <option value="online">Online</option>
        <option value="offline">Offline</option>
      </select>
    </div>
  )
}
