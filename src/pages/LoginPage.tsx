import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (authError) {
        setError(
          authError.code === 'email_not_confirmed'
            ? 'Your email is not verified yet. Open the confirmation link we sent before signing in, and check your spam folder if you cannot find it.'
            : authError.code === 'invalid_credentials'
              ? 'Sign in failed. Check your email and password, then try again.'
              : 'Could not sign in. Check your connection and try again.',
        )
        return
      }
      // AuthOnlyRoute owns the redirect when the session changes.
    } catch {
      setError('Could not sign in. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg-primary px-4 py-10 text-text-primary">
      <section
        className="w-full max-w-[26rem] py-4 sm:rounded-lg sm:border sm:border-border-panel sm:bg-bg-surface sm:p-8"
        aria-labelledby="login-title"
      >
        <div className="mb-7 flex items-center gap-2.5 tracking-tight">
          <img src="/favicon.svg" alt="" className="size-7" />
          <span className="font-semibold">SentinelBoard</span>
        </div>
        <h1 id="login-title" className="text-2xl font-semibold tracking-tight">
          Sign in
        </h1>
        <p className="mt-1 text-sm text-text-secondary">Continue to your investigation workspace.</p>

        {error && (
          <div
            className="mt-4 rounded-md border border-severity-critical/50 bg-bg-secondary p-3 text-sm text-text-primary"
            role="alert"
          >
            {error}
          </div>
        )}

        <form className="mt-5 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              className="h-11 bg-bg-input"
              id="login-email"
              autoComplete="email"
              autoFocus
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input
              className="h-11 bg-bg-input"
              id="login-password"
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>
          <Button className="h-11 w-full" disabled={submitting} type="submit">
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-text-secondary">
          No account yet?{' '}
          <Link
            className="inline-flex min-h-6 items-center text-accent-primary hover:underline"
            to="/signup"
          >
            Create one
          </Link>
        </p>
        <div className="mt-5 border-t border-border-default pt-4 text-center text-sm">
          <Link
            to="/demo"
            className="inline-flex min-h-9 items-center text-accent-primary hover:underline"
          >
            Explore a case without signing in →
          </Link>
        </div>
      </section>
    </main>
  )
}
