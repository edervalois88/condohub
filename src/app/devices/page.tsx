'use client'
/**
 * DevicesPage (IoT Real-Time Dashboard)
 * -------------------------------------
 * ES:
 *  - Carga inicial: RTK Query (REST) + deltas: Socket.IO (Redux slice).
 *  - KPIs animados, filtros con debounce, gráfica Recharts seleccionable y persistente.
 *  - Toasts online/offline; Export CSV (dataset filtrado).
 *  - Vista Grid/Table con ordenamiento + paginación (todo persistente en localStorage).
 *  - Latencia RTT WebSocket (ping/pong) y estado de conexión en UI.
 *
 * EN:
 *  - Initial data: RTK Query (REST) + deltas: Socket.IO (Redux slice).
 *  - Animated KPIs, debounced filters, selectable persistent Recharts chart.
 *  - Online/offline toasts; CSV export (filtered dataset).
 *  - Grid/Table view with sorting + pagination (all persisted in localStorage).
 *  - WebSocket RTT latency (ping/pong) and connection status in UI.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useDispatch, useSelector } from 'react-redux'
import { useGetDevicesQuery, useUpdateDeviceMutation, type Device } from '@/store/api'
import type { RootState } from '@/store'
import { seed, realtimeUpdate } from '@/store/devices.slice'

// ⬇️ Módulo /devices
import KPIs from './components/KPIs'
import FiltersBar from './components/Filters'
import TrendChart from './components/TrendChart'
import DevicesTable from './components/DevicesTable'
import {
  computeKpis,
  filterDevices,
  type Filters,
  type SortKey,
  type SortDir,
} from './utils'
import { devicesToCsv, downloadCsv } from './export'
import { useDeviceSocket } from './socket-hook'
import ToastProvider, { useToast } from '@/components/ui/Toast'

/**
 * DeviceCard
 * ----------
 * ES: Tarjeta compacta por dispositivo (para vista grid).
 * EN: Compact card per device (for grid view).
 */
function DeviceCard({ d, onToggle }: { d: Device; onToggle: (d: Device) => void }) {
  return (
    <div className="card">
      {/* Header: name + location + online/offline badge */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold">{d.name}</h3>
          <p className="text-xs opacity-70">{d.building ?? '-'} · Floor {d.floor ?? '-'}</p>
        </div>
        <span
          className={`text-xs px-2 py-0.5 rounded ${
            d.online ? 'bg-green-500/15 text-green-600' : 'bg-red-500/15 text-red-600'
          }`}
          title={d.online ? 'Device is online' : 'Device is offline'}
        >
          {d.online ? 'Online' : 'Offline'}
        </span>
      </div>

      {/* Body: type + reading (sensor) + toggle (actuator) */}
      <div className="mt-3 flex items-center gap-4">
        <div className="text-sm opacity-80 capitalize">Type: {d.type}</div>

        {d.type === 'sensor' && (
          <div className="text-sm">
            Reading:{' '}
            <span className="font-semibold">
              {typeof d.reading === 'number' ? d.reading.toFixed(1) : '-'}
            </span>{' '}
            °C
          </div>
        )}

        {'state' in d && (
          <button
            className="ml-auto px-3 py-1 border rounded text-sm hover:opacity-90 transition disabled:opacity-50"
            onClick={() => onToggle(d)}
            disabled={!d.online}
            title={!d.online ? 'Device offline' : d.state ? 'Turn Off' : 'Turn On'}
          >
            {d.state ? 'Turn Off' : 'Turn On'}
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * DevicesInner
 * ------------
 * ES: Lógica de datos & UI. Envuelto por ToastProvider.
 * EN: Data & UI logic. Wrapped by ToastProvider.
 */
function DevicesInner() {
  const dispatch = useDispatch()
  const { data } = useGetDevicesQuery() // ES: REST inicial / EN: Initial REST
  const [updateDevice] = useUpdateDeviceMutation()

  // 🧠 Slice normalizado
  const byId = useSelector((s: RootState) => s.devices.byId)
  const list = useMemo(() => Object.values(byId), [byId])

  // 🔔 Toasts (online/offline)
  const { push } = useToast()

  // 📈 Último tick por sensor (para la gráfica en vivo)
  const [lastTick, setLastTick] = useState<Record<string, number | null>>({})

  // 🛰️ Meta de socket: conexión y latencia
  const [meta, setMeta] = useState<{ connected: boolean; latencyMs: number | null }>({
    connected: false,
    latencyMs: null,
  })

  // 🌱 Sembrar store con REST al cargar
  useEffect(() => {
    if (data) dispatch(seed(data))
  }, [data, dispatch])

  // Ref para comparar online previo en el callback de WS
  const byIdRef = useRef(byId)
  useEffect(() => { byIdRef.current = byId }, [byId])

  // 🔄 Handler WS: reduce delta, toasts online/offline, cachea tick
  const onUpdate = useCallback(
    (payload: any) => {
      const prevOnline = byIdRef.current?.[payload.id]?.online
      dispatch(realtimeUpdate(payload))

      if (typeof payload.online === 'boolean' && prevOnline !== undefined && prevOnline !== payload.online) {
        push({
          title: 'Device status',
          message: `${payload.id} is now ${payload.online ? 'ONLINE' : 'OFFLINE'}`,
          variant: payload.online ? 'success' : 'warning',
        })
      }

      if (payload && payload.id && typeof payload.reading === 'number') {
        setLastTick((prev) => ({ ...prev, [payload.id]: payload.reading as number }))
      }
    },
    [dispatch, push]
  )

  // 🔌 Conectar socket (reporta meta de conexión/latencia)
  useDeviceSocket(onUpdate, { onMeta: setMeta })

  // -------------------------------
  // 🔍 Filtros con persistencia
  // -------------------------------
  const FILTERS_KEY = 'condohub-filters'
  const [filters, setFilters] = useState<Filters>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(FILTERS_KEY)
        if (saved) return JSON.parse(saved) as Filters
      } catch (err) {
        console.warn('Failed to load filters from localStorage', err)
      }
    }
    return { q: '', type: 'all', status: 'all' }
  })
  useEffect(() => {
    try { localStorage.setItem(FILTERS_KEY, JSON.stringify(filters)) } catch {}
  }, [filters])

  // Aplicar filtros (usa slice si está listo; si no, data cruda)
  const filtered = useMemo(
    () => filterDevices(list.length ? list : (data ?? []), filters),
    [list, data, filters]
  )

  // -------------------------------
  // 📊 Sensor seleccionado persistente (para Recharts)
  // -------------------------------
  const SENSOR_KEY = 'condohub-selected-sensor'
  const [selectedSensorId, setSelectedSensorId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      try { return localStorage.getItem(SENSOR_KEY) } catch {}
    }
    return null
  })

  const filteredSensors = useMemo(
    () => (filtered.length ? filtered : (data ?? [])).filter(d => d.type === 'sensor'),
    [filtered, data]
  )

  useEffect(() => {
    if (!filteredSensors.length) {
      if (selectedSensorId !== null) setSelectedSensorId(null)
      return
    }
    if (!selectedSensorId || !filteredSensors.some(s => s.id === selectedSensorId)) {
      setSelectedSensorId(filteredSensors[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredSensors])

  useEffect(() => {
    try {
      if (selectedSensorId) localStorage.setItem(SENSOR_KEY, selectedSensorId)
      else localStorage.removeItem(SENSOR_KEY)
    } catch {}
  }, [selectedSensorId])

  const selectedSensor = useMemo(
    () => filteredSensors.find(s => s.id === selectedSensorId) || null,
    [filteredSensors, selectedSensorId]
  )

  // -------------------------------
  // 🧭 Vista Grid/Table + sort/paginación (persistentes)
  // -------------------------------
  const VIEW_KEY = 'condohub-devices-view'
  const [view, setView] = useState<'grid' | 'table'>(() => {
    if (typeof window !== 'undefined') {
      const v = localStorage.getItem(VIEW_KEY)
      if (v === 'table' || v === 'grid') return v
    }
    return 'grid'
  })
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, view) } catch {} }, [view])

  const SORT_KEY = 'condohub-sort-key'
  const SORT_DIR = 'condohub-sort-dir'
  const PAGE_KEY = 'condohub-page'

  const [sortKey, setSortKey] = useState<SortKey>(() => {
    if (typeof window !== 'undefined') {
      const v = localStorage.getItem(SORT_KEY) as SortKey | null
      if (v) return v
    }
    return 'name'
  })
  const [sortDir, setSortDir] = useState<SortDir>(() => {
    if (typeof window !== 'undefined') {
      const v = localStorage.getItem(SORT_DIR) as SortDir | null
      if (v === 'asc' || v === 'desc') return v
    }
    return 'asc'
  })
  useEffect(() => { try { localStorage.setItem(SORT_KEY, sortKey) } catch {} }, [sortKey])
  useEffect(() => { try { localStorage.setItem(SORT_DIR, sortDir) } catch {} }, [sortDir])

  const [page, setPage] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const v = Number(localStorage.getItem(PAGE_KEY))
      if (!Number.isNaN(v) && v >= 1) return v
    }
    return 1
  })
  useEffect(() => { try { localStorage.setItem(PAGE_KEY, String(page)) } catch {} }, [page])

  const pageSize = 6

  // Cambiar sort: misma key alterna dir; key nueva -> asc
  const handleSort = (k: SortKey) => {
    setPage(1) // reset paginación al cambiar orden
    setSortDir(prev => (sortKey === k ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'))
    setSortKey(k)
  }

  // -------------------------------
  // 🔧 Acciones
  // -------------------------------
  const onToggle = async (d: Device) => {
    await updateDevice({ id: d.id, patch: { state: !d.state } })
  }

  const exportCsv = () => {
    const dataset = filtered.length ? filtered : (data ?? [])
    const csv = devicesToCsv(dataset)
    downloadCsv(
      `devices-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`,
      csv
    )
  }

  // KPIs (cálculo 1 sola vez por render)
  const { total, online, avgTemp } = useMemo(
    () => computeKpis(filtered.length ? filtered : (data ?? [])),
    [filtered, data]
  )

  return (
    <div className="max-w-6xl mx-auto py-6 px-4">
      {/* Header: título, estado WS, selector sensor, toggles de vista, export, back */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>
          Devices
        </h1>

        <div className="flex items-center gap-3">
          {/* Latency/connection badge */}
          <span
            className={`text-xs px-2 py-1 rounded border ${
              meta.connected ? 'opacity-100' : 'opacity-70'
            }`}
            title={meta.connected ? 'WebSocket connected' : 'WebSocket disconnected'}
          >
            {meta.connected ? `WS: ${meta.latencyMs ?? '…'} ms` : 'WS: disconnected'}
          </span>

          {/* Sensor selector (si hay sensores) */}
          {filteredSensors.length > 0 && (
            <select
              className="input sm:max-w-[240px]"
              value={selectedSensorId ?? ''}
              onChange={(e) => setSelectedSensorId(e.target.value || null)}
              title="Sensor for live chart"
            >
              {filteredSensors.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
              ))}
            </select>
          )}

          {/* Toggle Grid/Table */}
          <div className="flex items-center gap-1">
            <button
              className={`btn btn-outline ${view === 'grid' ? 'opacity-100' : 'opacity-70'}`}
              onClick={() => setView('grid')}
              title="Grid view"
            >
              Grid
            </button>
            <button
              className={`btn btn-outline ${view === 'table' ? 'opacity-100' : 'opacity-70'}`}
              onClick={() => setView('table')}
              title="Table view"
            >
              Table
            </button>
          </div>

          <button
            className="px-3 py-1 border rounded text-sm hover:opacity-90 transition"
            onClick={exportCsv}
            title="Export current filtered list to CSV"
          >
            Export CSV
          </button>
          <Link className="text-sm underline" href="/">← Back</Link>
        </div>
      </div>

      {/* KPIs (animados con framer-motion en el componente) */}
      <KPIs total={total} online={online} avgTemp={avgTemp} />

      {/* Filtros (debounce 300ms en <FiltersBar/>) */}
      <FiltersBar value={filters} onChange={setFilters} />

      {/* Gráfica en vivo (si hay sensor seleccionado) */}
      {selectedSensor && (
        <div className="my-6">
          <TrendChart
            title={`Trend: ${selectedSensor.name}`}
            initial={selectedSensor.reading ?? null}
            tick={lastTick[selectedSensor.id] ?? null}
          />
        </div>
      )}

      {/* Contenido: Grid o Table */}
      {view === 'table' ? (
        <div className="mt-4">
          <DevicesTable
            data={filtered.length ? filtered : (data ?? [])}
            page={page}
            pageSize={pageSize}
            onPageChange={(p) => setPage(Math.max(1, p))}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            onToggle={onToggle}
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-4">
          {(filtered.length ? filtered : (data ?? [])).map((d) => (
            <DeviceCard key={d.id} d={d} onToggle={onToggle} />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * DevicesPage (export default)
 * ----------------------------
 * ES: Envuelve todo con el ToastProvider para notificaciones globales del módulo.
 * EN: Wrap everything with ToastProvider for module-scoped global notifications.
 */
export default function DevicesPage() {
  return (
    <ToastProvider>
      <DevicesInner />
    </ToastProvider>
  )
}
