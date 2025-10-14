/**
 * ES: Slice para actualizaciones en tiempo real (WebSocket).
 * EN: Slice to handle real-time updates from WebSocket.
 */
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { Device } from './api'

type State = { byId: Record<string, Device> }
const initial: State = { byId: {} }

const devices = createSlice({
  name: 'devices',
  initialState: initial,
  reducers: {
    // ES: Inyecta la lista inicial (REST) en el mapa por id
    // EN: Seed initial REST list into by-id map
    seed(state, a: PayloadAction<Device[]>) {
      a.payload.forEach(d => { state.byId[d.id] = d })
    },
    // ES: Aplica delta recibido por WebSocket sobre el mapa
    // EN: Apply WebSocket delta into the by-id map
    realtimeUpdate(state, a: PayloadAction<Partial<Device> & { id: string }>) {
      const curr = state.byId[a.payload.id] || { id: a.payload.id, name:'Unknown', type:'sensor', online:false }
      state.byId[a.payload.id] = { ...curr, ...a.payload }
    },
  },
})

export const { seed, realtimeUpdate } = devices.actions
export default devices.reducer
