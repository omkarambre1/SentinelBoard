import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'

// Keep the public reader and local file analysis independent of the auth client.
const Workspace = lazy(() => import('./Workspace'))
const Casebook = lazy(() => import('@/pages/Casebook'))
const configured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

function Setup() {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-24">
      <h1 className="text-xl font-semibold">Workspace setup required</h1>
      <p>Configure Supabase using the setup guide in the README to use a private workspace.</p>
      <Link className="text-accent-primary underline" to="/demo">
        Open the casebook without an account
      </Link>
    </main>
  )
}

export default function App() {
  const reader = <Casebook configured={configured} />
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="p-6 text-text-secondary" role="status">
            Opening SentinelBoard…
          </div>
        }
      >
        <Routes>
          <Route path="demo/:caseId?" element={reader} />
          <Route path="demo/:caseId/lab" element={<Casebook configured={configured} lab />} />
          {configured ? (
            <Route path="/*" element={<Workspace />} />
          ) : (
            <>
              <Route index element={<Navigate to="/demo" replace />} />
              <Route path="*" element={<Setup />} />
            </>
          )}
        </Routes>
      </Suspense>
      <Toaster />
    </BrowserRouter>
  )
}
