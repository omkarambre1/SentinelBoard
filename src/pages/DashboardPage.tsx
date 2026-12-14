import { useQuery } from '@tanstack/react-query'
import { FlaskConical } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatCard } from '@/components/dashboard/StatCard'
import { RecentEventsList } from '@/components/dashboard/RecentEventsList'
import { RecentIncidentsList } from '@/components/dashboard/RecentIncidentsList'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Event as SecurityEvent, Incident } from '@/types/database'

interface DashboardData {
  counts: {
    events24h: number
    criticalEvents: number
    activeIncidents: number
    enrichedIocs: number
    scanFindings: number
  }
  recentEvents: SecurityEvent[]
  recentIncidents: Incident[]
}

function ensureSuccess(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

async function fetchDashboardData(): Promise<DashboardData> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const [
    events24h,
    criticalEvents,
    activeIncidents,
    enrichedIocs,
    scanFindings,
    recentEvents,
    recentIncidents,
  ] = await Promise.all([
    supabase.from('events').select('id', { count: 'exact', head: true }).gte('event_time', since),
    supabase.from('events').select('id', { count: 'exact', head: true }).eq('severity', 'critical'),
    supabase
      .from('incidents')
      .select('id', { count: 'exact', head: true })
      .in('status', ['open', 'investigating', 'contained']),
    supabase.from('iocs').select('id, ioc_enrichments!inner(id)', { count: 'exact', head: true }),
    supabase.from('scan_findings').select('id', { count: 'exact', head: true }),
    supabase.from('events').select('*').order('event_time', { ascending: false }).limit(15),
    supabase.from('incidents').select('*').order('updated_at', { ascending: false }).limit(5),
  ])

  for (const result of [
    events24h,
    criticalEvents,
    activeIncidents,
    enrichedIocs,
    scanFindings,
    recentEvents,
    recentIncidents,
  ]) {
    ensureSuccess(result.error)
  }

  return {
    counts: {
      events24h: events24h.count ?? 0,
      criticalEvents: criticalEvents.count ?? 0,
      activeIncidents: activeIncidents.count ?? 0,
      enrichedIocs: enrichedIocs.count ?? 0,
      scanFindings: scanFindings.count ?? 0,
    },
    recentEvents: (recentEvents.data ?? []) as SecurityEvent[],
    recentIncidents: (recentIncidents.data ?? []) as Incident[],
  }
}

export function DashboardPage() {
  const { user } = useAuth()
  const dashboard = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: fetchDashboardData,
    enabled: Boolean(user),
    staleTime: 0,
    refetchOnMount: 'always',
  })

  const data = dashboard.data
  const totals = [
    { label: 'Events', description: 'Last 24 hours', value: data?.counts.events24h },
    { label: 'Critical events', description: 'All time', value: data?.counts.criticalEvents },
    {
      label: 'Active incidents',
      description: 'Open, investigating or contained',
      value: data?.counts.activeIncidents,
    },
    { label: 'IOCs enriched', description: 'All time', value: data?.counts.enrichedIocs },
    { label: 'Scan findings', description: 'All uploads', value: data?.counts.scanFindings },
  ]

  return (
    <div className="min-h-0 flex-1 overflow-y-auto" aria-labelledby="dashboard-title">
      <div className="mx-auto w-[92%] max-w-[79rem] py-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border-panel pb-5">
          <h1 id="dashboard-title" className="text-2xl font-semibold tracking-tight">
            Dashboard
          </h1>
          <Link
            to="/detections"
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border-default bg-bg-secondary px-3 text-sm font-medium hover:bg-bg-tertiary"
          >
            <FlaskConical aria-hidden="true" className="size-4 text-accent-primary" />
            Detection Lab <span className="sr-only">Replay events and test a detection rule.</span>
          </Link>
        </header>

        {dashboard.isError && (
          <div
            className="mb-3 flex flex-wrap items-center justify-between gap-3 border-l-4 border-severity-critical bg-bg-secondary p-3 text-sm"
            role="alert"
          >
            <span>
              {data
                ? 'Refresh failed. Showing the last loaded data. Check your connection and retry.'
                : 'Dashboard data could not be loaded. Check your connection and try again.'}
            </span>
            <Button onClick={() => void dashboard.refetch()} size="sm" variant="outline">
              Retry
            </Button>
          </div>
        )}

        {data && data.recentEvents.length > 4 && (
          <nav
            className="mb-3 flex flex-wrap gap-x-5 text-sm text-accent-primary @min-[55rem]/workspace:hidden"
            aria-label="Dashboard sections"
          >
            <a href="#recent-incidents-title" className="inline-flex min-h-11 items-center">
              Recent incidents ↓
            </a>
            <a href="#totals-title" className="inline-flex min-h-11 items-center">
              Workspace totals ↓
            </a>
          </nav>
        )}
        <div className="grid items-start gap-8 @min-[55rem]/workspace:grid-cols-[minmax(0,1.65fr)_minmax(20rem,1fr)]">
          {dashboard.isPending ? (
            <section className="space-y-3" aria-label="Loading recent events">
              <Skeleton className="h-6 w-40" />
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton className="h-12 w-full" key={index} />
              ))}
            </section>
          ) : data ? (
            <RecentEventsList events={data.recentEvents} />
          ) : (
            <p className="py-3 text-sm text-text-secondary">
              Recent events and incidents are unavailable until the database connection recovers.
            </p>
          )}
          <div className="min-w-0 space-y-8">
            {dashboard.isPending ? (
              <section aria-label="Loading recent incidents" className="space-y-3">
                <Skeleton className="h-6 w-40" />
                {Array.from({ length: 3 }, (_, index) => (
                  <Skeleton className="h-12 w-full" key={index} />
                ))}
              </section>
            ) : (
              data && <RecentIncidentsList incidents={data.recentIncidents} />
            )}
            <section aria-labelledby="totals-title">
              <h2
                id="totals-title"
                className="border-b border-border-panel pb-3 text-base font-semibold tracking-tight"
              >
                Workspace totals
              </h2>
              {totals.map((item) => (
                <StatCard
                  key={item.label}
                  {...item}
                  loading={dashboard.isPending}
                  error={dashboard.isError && !data}
                />
              ))}
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
