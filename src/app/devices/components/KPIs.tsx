'use client'
/**
 * ES: KPIs con animación suave (framer-motion) para resaltar cambios.
 * EN: KPIs with smooth animation (framer-motion) to emphasize changes.
 */
import { motion } from 'framer-motion'

export default function KPIs(props: { total: number; online: number; avgTemp: number | null }) {
  const { total, online, avgTemp } = props
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      <div className="card">
        <div className="text-sm opacity-70">Total</div>
        <motion.div key={total} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-bold">
          {total}
        </motion.div>
        <div className="text-xs opacity-60 mt-1">Registered devices</div>
      </div>

      <div className="card">
        <div className="text-sm opacity-70">Online</div>
        <motion.div key={online} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-bold">
          {online}/{total}
        </motion.div>
        <div className="text-xs opacity-60 mt-1">Availability</div>
      </div>

      <div className="card">
        <div className="text-sm opacity-70">Avg Temp</div>
        <motion.div key={avgTemp ?? 'na'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-bold">
          {avgTemp == null ? '-' : `${avgTemp.toFixed(1)} °C`}
        </motion.div>
        <div className="text-xs opacity-60 mt-1">Sensors</div>
      </div>
    </div>
  )
}
