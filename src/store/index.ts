/**
 * ES: Store de Redux con:
 *  - devices slice (tiempo real)
 *  - api (RTK Query) para REST
 *
 * EN: Redux store with:
 *  - devices slice (real-time)
 *  - api (RTK Query) for REST
 */
import { configureStore } from '@reduxjs/toolkit'
import devices from './devices.slice'
import { api } from './api'

export const store = configureStore({
  reducer: {
    devices,
    [api.reducerPath]: api.reducer,
  },
  middleware: (gDM) => gDM().concat(api.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
