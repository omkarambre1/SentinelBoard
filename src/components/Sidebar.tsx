import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  FileSearch,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Search,
  Settings,
  ShieldAlert,
  Target,
  X,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/ioc', label: 'IOC Enrichment', icon: Search },
  { to: '/events', label: 'Event Feed', icon: Radio },
  { to: '/detections', label: 'Detection Lab', icon: FlaskConical },
  { to: '/attack', label: 'ATT&CK Map', icon: Target },
  { to: '/scans', label: 'Scan Results', icon: FileSearch },
  { to: '/incidents', label: 'Incidents', icon: ShieldAlert },
  { to: '/demo', label: 'Casebook', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Brand() {
  return (
    <Link
      to="/dashboard"
      className="flex min-h-12 items-center gap-2.5 font-semibold tracking-tight text-text-primary"
      title="SentinelBoard dashboard"
    >
      <img src="/favicon.svg" width="24" height="26" alt="" />
      <span className="nav-copy">SentinelBoard</span>
    </Link>
  )
}

export function Sidebar() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const drawer = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 48rem)')
    const closeOnResize = () => {
      if (wide.matches) drawer.current?.close()
    }
    wide.addEventListener('change', closeOnResize)
    return () => wide.removeEventListener('change', closeOnResize)
  }, [])

  async function handleSignOut() {
    setBusy(true)
    setError('')
    try {
      const { error: signOutError } = await signOut()
      if (signOutError) throw signOutError
      navigate('/login', { replace: true })
    } catch {
      setError('Sign out failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function menu(mobile: boolean) {
    return (
      <>
        <header className="flex min-h-16 shrink-0 items-center justify-between border-b border-border-panel px-5">
          <Brand />
          {mobile && (
            <button
              type="button"
              className="grid size-11 place-items-center"
              onClick={() => drawer.current?.close()}
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
          )}
        </header>
        <nav
          aria-label="Primary navigation"
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2.5"
        >
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} title={label} className="nav-item">
              <Icon aria-hidden="true" size={18} strokeWidth={1.7} />
              <span className="nav-copy">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="shrink-0 border-t border-border-panel p-2.5">
          {error && (
            <p className="break-words px-1 pb-1 text-xs text-severity-critical" role="alert">
              {error}
            </p>
          )}
          <button
            className="nav-item w-full"
            onClick={handleSignOut}
            disabled={busy}
            type="button"
            title="Sign Out"
          >
            <LogOut aria-hidden="true" size={18} />
            <span className="nav-copy">{busy ? 'Signing out…' : 'Sign Out'}</span>
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <aside className="workspace-nav hidden shrink-0 flex-col border-r border-border-panel bg-bg-surface md:flex">
        {menu(false)}
      </aside>
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border-panel bg-bg-surface px-4 md:hidden">
        <Brand />
        <button
          className="flex min-h-12 items-center gap-2 text-sm text-text-secondary"
          type="button"
          aria-haspopup="dialog"
          aria-label="Open navigation"
          onClick={() => drawer.current?.showModal()}
        >
          <span className="max-[360px]:sr-only">
            {links.find((link) => link.to === pathname)?.label}
          </span>
          <Menu size={19} />
        </button>
      </header>
      <dialog
        ref={drawer}
        aria-label="Workspace navigation"
        className="workspace-drawer"
        onClick={(event) => {
          const target = event.target as HTMLElement
          if (target.closest('a')) {
            drawer.current?.close()
            document.getElementById('main-content')?.focus()
          } else if (target === drawer.current && event.clientX > target.getBoundingClientRect().right)
            drawer.current.close()
        }}
      >
        {menu(true)}
      </dialog>
    </>
  )
}
