import LayoutNav from '@/components/LayoutNav'

export default function Home() {
  return (
    <>
      <LayoutNav />
      <main className="min-h-[calc(100vh-64px)] grid place-items-center p-6">
        <div className="card max-w-lg w-full text-center">
          <h1 className="text-3xl font-bold" style={{ color: 'var(--primary)' }}>
            CondoHub
          </h1>
          <p className="mt-3" style={{ color: 'var(--secondary)' }}>
            Tailwind + Dark mode ✅
          </p>
        </div>
      </main>
    </>
  )
}
