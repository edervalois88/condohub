'use client'
/**
 * ES: Gráfica de tendencia en tiempo real para un sensor usando Recharts.
 * EN: Real-time trend chart for a sensor using Recharts.
 */
import { useEffect, useRef, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

type Point = { t: string; v: number }
type Props = {
  // ES: lectura actual opcional (para iniciar buffer)
  // EN: optional current reading (to seed buffer)
  initial?: number | null
  // ES: nueva lectura push (desde WebSocket)
  // EN: new pushed reading (from WebSocket)
  tick?: number | null
  // ES: título del sensor
  // EN: sensor title
  title: string
}

/** ES: Utilidad para timestamp corto HH:MM:SS
 *  EN: Utility for short HH:MM:SS timestamp */
function stamp() {
  const d = new Date()
  return d.toLocaleTimeString([], { hour12: false })
}

export default function TrendChart({ initial, tick, title }: Props) {
  const [data, setData] = useState<Point[]>([])
  const initialized = useRef(false)

  // ES: Semilla inicial (si hay) solo una vez.
  // EN: Seed initial reading (if any) once.
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true
      if (typeof initial === 'number') {
        setData([{ t: stamp(), v: initial }])
      }
    }
  }, [initial])

  // ES: En cada “tick” (lectura nueva), agregamos punto y recortamos a 20.
  // EN: On each tick, append point and keep the last 20 samples.
  useEffect(() => {
    if (typeof tick === 'number') {
      setData(prev => {
        const next = [...prev, { t: stamp(), v: tick }]
        return next.slice(-20)
      })
    }
  }, [tick])

  return (
    <div className="card">
      <div className="text-sm opacity-70 mb-2">{title}</div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="t" hide />
            <YAxis domain={['auto', 'auto']} />
            <Tooltip />
            {/* ES: No forzamos color; dejamos el default (consigna del proyecto) */}
            {/* EN: No specific color to keep defaults per your style guide */}
            <Line type="monotone" dataKey="v" dot={false} isAnimationActive />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
