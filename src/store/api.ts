/**
 * ES: RTK Query para consumo REST (lista y actualización).
 * EN: RTK Query setup for REST (list & update).
 */
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { Device } from '@/../pages/api/devices'

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api/' }),
  tagTypes: ['Device'],
  endpoints: (b) => ({
    getDevices: b.query<Device[], void>({
      query: () => 'devices',
      providesTags: ['Device'],
    }),
    updateDevice: b.mutation<{ ok: true; id: string; patch: Partial<Device> }, { id: string; patch: Partial<Device> }>({
      query: ({ id, patch }) => ({
        url: `devices?id=${id}`,
        method: 'PUT',
        body: patch,
      }),
      invalidatesTags: ['Device'],
    }),
  }),
})

export const { useGetDevicesQuery, useUpdateDeviceMutation } = api
export type { Device }
