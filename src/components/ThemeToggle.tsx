// src/components/ThemeToggle.tsx
'use client'

import { useEffect, useState } from 'react'

/**
 * ES: Toggle de tema sin warnings de hidratación.
 *  - Renderiza SIEMPRE el <button> para que el árbol sea estable.
 *  - El contenido (icono/label) se marca con `suppressHydrationWarning`,
 *    porque puede diferir entre SSR y cliente en el primer render.
 *
 * EN: Theme toggle without hydration warnings.
 *  - Always renders the <button> for a stable tree.
 *  - The inner label/icon uses `suppressHydrationWarning` because it may
 *    differ between SSR and client on first paint.
 */
export default function ThemeToggle() {
  // ES: Estado local para reflejar la clase actual del <html>.
  // EN: Local state mirrors the <html> class.
  const [mounted, setMounted] = useState(false)
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    setMounted(true)
    const root = document.documentElement
    setIsDark(root.classList.contains('dark'))

    // ES: (Opcional) Reacciona a cambios del SO (solo si no hay preferencia guardada).
    // EN: (Optional) React to OS changes (only if no explicit preference is stored).
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onMql = (ev: MediaQueryListEvent) => {
      const saved = localStorage.getItem('theme')
      if (!saved) {
        root.classList.toggle('dark', ev.matches)
        setIsDark(ev.matches)
      }
    }
    mql.addEventListener('change', onMql)
    return () => mql.removeEventListener('change', onMql)
  }, [])

  const toggle = () => {
    const next = !isDark
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
    setIsDark(next)
  }

  // ES: Renderizamos SIEMPRE el botón para estabilizar el árbol.
  // EN: ALWAYS render the button to keep the tree stable.
  return (
    <button
      onClick={toggle}
      aria-pressed={isDark}
      className="px-3 py-1 rounded border text-sm bg-[var(--card)] hover:opacity-90 transition"
      title="Toggle theme"
    >
      {/* 
        ES: Este span puede diferir entre SSR y cliente (ej. ícono/label),
            por eso suprimimos el warning SOLO aquí.
        EN: This span may differ between SSR and client (icon/label),
            so we suppress hydration warning ONLY at this point.
      */}
      <span suppressHydrationWarning>
        {mounted && isDark ? '🌙 Dark' : '☀️ Light'}
      </span>
    </button>
  )
}
