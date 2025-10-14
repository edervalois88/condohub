'use client'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'

export default function LayoutNav() {
  return (
    <header className="bg-[var(--card)]" style={{ borderBottom:'1px solid rgba(0,0,0,.05)' }}>
      <div className="max-w-5xl mx-auto p-4 flex items-center justify-between">
        <div className="font-semibold" style={{ color:'var(--primary)' }}>
          CondoHub
        </div>
        <nav className="flex items-center gap-4">
          <Link className="hover:underline" href="/">Inicio</Link>
          <Link className="hover:underline" href="/devices">Dispositivos</Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
