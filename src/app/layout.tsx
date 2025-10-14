// src/app/layout.tsx
import './globals.css'
import type { Metadata } from 'next'
import Script from 'next/script'
import ClientProviders from './client-providers'

export const metadata: Metadata = { title: 'CondoHub' }

/**
 * ES: Script que fija la clase 'dark' ANTES de hidratar (evita mismatches).
 * EN: Pre-hydration theme script sets 'dark' class BEFORE hydration to avoid mismatches.
 */
const themeInit = `
(function(){
  try {
    var saved = localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = saved ? saved === 'dark' : prefersDark;
    document.documentElement.classList.toggle('dark', dark);
  } catch(e){}
})();
`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // ES: Marcamos como tolerante ante pequeñas discrepancias.
    // EN: Mark tolerant to minor SSR/CSR diffs.
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* ES: Corre antes de hidratar; evita que el cliente “reorganice” el DOM. 
            EN: Runs before hydration; prevents client-side reflows/mismatches. */}
        <Script id="theme-init" strategy="beforeInteractive">{themeInit}</Script>
      </head>
      <body suppressHydrationWarning className="min-h-screen">
        {/* ES: Inyecta Redux/RTK en toda la app (Client Component). 
            EN: Inject Redux/RTK app-wide (Client Component). */}
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  )
}
