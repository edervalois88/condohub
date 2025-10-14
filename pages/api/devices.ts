/**
 * ES: API REST mock de dispositivos.
 *  - GET: devuelve la lista
 *  - PUT: aplica un parche { id, patch } para simular cambios (ej. toggles)
 *
 * EN: Mock REST API for devices.
 *  - GET: list devices
 *  - PUT: apply a patch { id, patch } to simulate changes (e.g., toggles)
 */
import type { NextApiRequest, NextApiResponse } from 'next'

export type Device = {
  id: string
  name: string
  type: 'lock' | 'light' | 'sensor'
  online: boolean
  reading?: number  // sensores (ej. temperatura)
  state?: boolean   // actuadores (on/off)
  floor?: number
  building?: string
}

// ES: Base de datos en memoria (mock)
// EN: In-memory DB (mock)
let DEVICES: Device[] = [
  { id:'dev-001', name:'Lobby Temp',   type:'sensor', online:true,  reading:21.4, building:'A', floor:0 },
  { id:'dev-002', name:'Parking Light',type:'light',  online:true,  state:true,    building:'A', floor:-1 },
  { id:'dev-003', name:'Main Door',    type:'lock',   online:false, state:false,   building:'B', floor:0 },
  { id:'dev-004', name:'Roof Temp',    type:'sensor', online:true,  reading:28.1,  building:'B', floor:5 },
]

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    return res.status(200).json(DEVICES)
  }

  if (req.method === 'PUT') {
    const id = (req.query.id as string) ?? ''
    const patch = req.body as Partial<Device>
    DEVICES = DEVICES.map(d => d.id === id ? { ...d, ...patch } : d)
    return res.status(200).json({ ok: true, id, patch })
  }

  return res.status(405).end()
}
