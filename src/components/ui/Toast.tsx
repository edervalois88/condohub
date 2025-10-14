'use client'
/**
 * Toast Provider & Hook
 * ---------------------
 * ES:
 *  - Componente y hook para mostrar notificaciones flotantes (toast) en pantalla.
 *  - Se usa para informar eventos en tiempo real (dispositivo online/offline).
 *  - Implementación ligera sin librerías externas (control propio con Context + Timer).
 *
 * EN:
 *  - Toast provider & hook for lightweight floating notifications.
 *  - Used to display real-time feedback (device online/offline changes).
 *  - Pure React implementation (Context + internal timers), no external deps.
 */

import { createContext, useContext, useState, useCallback, useEffect } from 'react'

// ----------------------------
// Type definitions
// ----------------------------

// ES: Tipos de notificación disponibles
// EN: Notification types available
type ToastVariant = 'info' | 'success' | 'warning' | 'error'

// ES: Estructura del toast individual
// EN: Single toast structure
export interface ToastMessage {
  id?: string
  title?: string
  message: string
  variant?: ToastVariant
  duration?: number // en ms
}

// ----------------------------
// Context
// ----------------------------

interface ToastContextValue {
  push: (toast: ToastMessage) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

/**
 * Hook useToast
 * -------------
 * ES: Permite disparar notificaciones desde cualquier parte del árbol.
 * EN: Allows triggering toasts anywhere in the tree.
 */
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}

/**
 * ToastProvider
 * -------------
 * ES: Envuelve la app y administra la cola de notificaciones.
 * EN: Wraps the app and manages the toast queue.
 */
export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  // ES: Agrega un nuevo toast a la lista, con ID y duración automática.
  // EN: Adds new toast with auto ID and duration.
  const push = useCallback((t: ToastMessage) => {
    const id = Math.random().toString(36).substring(2, 9)
    const toast: ToastMessage = {
      id,
      variant: t.variant ?? 'info',
      duration: t.duration ?? 4000,
      title: t.title ?? '',
      message: t.message,
    }
    setToasts((prev) => [...prev, toast])
  }, [])

  // ES: Limpieza automática tras duración especificada.
  // EN: Auto cleanup after toast duration expires.
  useEffect(() => {
    if (!toasts.length) return
    const timers = toasts.map((t) =>
      setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== t.id)), t.duration)
    )
    return () => timers.forEach(clearTimeout)
  }, [toasts])

  return (
    <ToastContext.Provider value={{ push }}>
      {children}

      {/* ES: Contenedor flotante de toasts. EN: Floating toast container. */}
      <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded-lg shadow-lg text-sm border transition-all
              ${
                t.variant === 'success'
                  ? 'bg-green-500/90 text-white border-green-600'
                  : t.variant === 'warning'
                  ? 'bg-yellow-500/90 text-black border-yellow-700'
                  : t.variant === 'error'
                  ? 'bg-red-500/90 text-white border-red-700'
                  : 'bg-gray-800/90 text-white border-gray-700'
              }`}
          >
            {t.title && <strong className="block mb-1">{t.title}</strong>}
            <p>{t.message}</p>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
