/**
 * ES: Servidor Socket.IO sobre el server de Next.
 *  - path: '/api/socket'
 *  - emite actualizaciones cada 3s para simular telemetría de sensores
 *
 * EN: Socket.IO server over Next's HTTP server.
 *  - path: '/api/socket'
 *  - emits updates every 3s to simulate sensor telemetry
 */
import type { NextApiRequest, NextApiResponse } from 'next'
import { Server as NetServer } from 'http'
import { Server as IOServer } from 'socket.io'

type SocketServer = NetServer & { io?: IOServer }

// ES: Desactiva bodyParser para permitir handshake WebSocket
// EN: Disable bodyParser to allow WebSocket handshake
export const config = { api: { bodyParser: false } }

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const server = res.socket?.server as unknown as SocketServer

  if (!server.io) {
    const io = new IOServer(server, { path: '/api/socket' })
    server.io = io

    // handshake de conexión y ping/pong para medir latencia
    io.on('connection', (socket) => {
      // EN: client sends ts; server echoes it back so client computes RTT
      // ES: el cliente envía ts; el server lo reenvía para que el cliente calcule RTT
      socket.on('ping', (clientTs?: number) => {
        socket.emit('pong', clientTs ?? Date.now())
      })
    })

    // ...tu simulación de lecturas cada 3s permanece igual...
    setInterval(() => {
      io.emit('device:update', {
        id: 'dev-001',
        reading: +(20 + Math.random() * 6).toFixed(2),
        online: true,
      })
      io.emit('device:update', {
        id: 'dev-004',
        reading: +(24 + Math.random() * 8).toFixed(2),
        online: Math.random() > 0.05,
      })
    }, 3000)
  }

  res.end()
}
