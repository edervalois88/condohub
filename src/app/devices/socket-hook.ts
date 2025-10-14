'use client'
/**
 * useDeviceSocket (with latency & fallback)
 * ----------------------------------------
 * ES:
 *  - Conecta a Socket.IO y reporta meta: { connected, latencyMs } vía callback.
 *  - Si falla o se fuerza MOCK, simula lecturas con setInterval.
 *  - Reconexión con backoff y heartbeat ping/pong para medir latencia.
 *
 * EN:
 *  - Connects to Socket.IO and reports meta: { connected, latencyMs } via callback.
 *  - If it fails or MOCK is forced, simulates readings with setInterval.
 *  - Exponential reconnect and ping/pong heartbeat for latency measurement.
 */

import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import type { Device } from '@/store/api'

export type DeviceDelta = Partial<Device> & { id: string }

type Meta = { connected: boolean; latencyMs: number | null }

type Options = {
  forceMock?: boolean
  mockIntervalMs?: number
  mockTargets?: string[]
  onMeta?: (meta: Meta) => void
}

export function useDeviceSocket(
  onUpdate: (payload: DeviceDelta) => void,
  opts: Options = {}
) {
  const {
    forceMock = process.env.NEXT_PUBLIC_USE_MOCK_WS === '1',
    mockIntervalMs = 3000,
    mockTargets = ['dev-001', 'dev-004'],
    onMeta,
  } = opts

  const socketRef = useRef<Socket | null>(null)
  const mockTimerRef = useRef<NodeJS.Timeout | null>(null)
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const lastPingTsRef = useRef<number | null>(null)
  const stoppedRef = useRef(false)

  useEffect(() => {
    stoppedRef.current = false

    if (forceMock) {
      onMeta?.({ connected: false, latencyMs: null })
      startMock()
    } else {
      startSocket().catch(() => startMock())
    }

    return () => {
      stoppedRef.current = true
      stopSocket()
      stopMock()
      onMeta?.({ connected: false, latencyMs: null })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forceMock])

  async function startSocket() {
    try { await fetch('/api/socket') } catch {}

    const socket = io({ path: '/api/socket', transports: ['websocket'], reconnection: false })
    socketRef.current = socket

    socket.on('connect', () => {
      reconnectAttemptsRef.current = 0
      onMeta?.({ connected: true, latencyMs: null })
      startHeartbeat()
    })

    socket.on('device:update', (payload: DeviceDelta) => {
      onUpdate(payload)
      // llegada de datos también implica vida del canal
    })

    // 🔁 pong: medimos RTT
    socket.on('pong', (echoTs?: number) => {
      const sent = echoTs ?? lastPingTsRef.current
      if (typeof sent === 'number') {
        const rtt = Date.now() - sent
        onMeta?.({ connected: true, latencyMs: rtt })
      }
      lastPingTsRef.current = null
    })

    socket.on('disconnect', () => {
      onMeta?.({ connected: false, latencyMs: null })
      stopHeartbeat()
      scheduleReconnect()
    })

    socket.on('connect_error', () => {
      onMeta?.({ connected: false, latencyMs: null })
      stopHeartbeat()
      scheduleReconnect()
    })
  }

  function stopSocket() {
    if (socketRef.current) {
      socketRef.current.removeAllListeners()
      socketRef.current.disconnect()
      socketRef.current = null
    }
    stopHeartbeat()
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
  }

  function scheduleReconnect() {
    if (stoppedRef.current) return
    const attempt = (reconnectAttemptsRef.current += 1)
    const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000)
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current)
    reconnectTimerRef.current = setTimeout(() => {
      if (stoppedRef.current) return
      startSocket().catch(() => {
        if (attempt >= 3) startMock()
      })
    }, delay)
  }

  // Heartbeat ping/pong: cada 10s
  function startHeartbeat() {
    stopHeartbeat()
    heartbeatRef.current = setInterval(() => {
      const s = socketRef.current
      if (!s || s.disconnected) return
      lastPingTsRef.current = Date.now()
      try { s.emit('ping', lastPingTsRef.current) } catch {}
    }, 10000) as unknown as NodeJS.Timeout
  }
  function stopHeartbeat() {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current)
      heartbeatRef.current = null
    }
  }

  // 🧪 Simulación local
  function startMock() {
    stopMock()
    mockTimerRef.current = setInterval(() => {
      mockTargets.forEach((id) => {
        const reading =
          id.endsWith('001') ? +(20 + Math.random() * 6).toFixed(2)
                             : +(24 + Math.random() * 8).toFixed(2)
        onUpdate({ id, reading, online: Math.random() > 0.03 })
      })
    }, mockIntervalMs)
  }
  function stopMock() {
    if (mockTimerRef.current) {
      clearInterval(mockTimerRef.current)
      mockTimerRef.current = null
    }
  }
}
