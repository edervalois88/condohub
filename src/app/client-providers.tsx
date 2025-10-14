'use client'
/**
 * client-providers.tsx
 * --------------------
 * Componente cliente que inyecta el store global de Redux en TODA la app.
 * - 'use client' obliga a renderizar este archivo en el cliente.
 * - Export default: requerido para importación como <ClientProviders/>.
 */

import { Provider } from 'react-redux'
import { store } from '@/store' // gracias al alias "@/*" -> "src/*"

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return <Provider store={store}>{children}</Provider>
}
