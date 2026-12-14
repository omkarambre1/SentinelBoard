import { SeverityBadge } from '@/components/ioc/SeverityBadge'
import { Link } from 'react-router-dom'
import type { Incident } from '@/types/database'
import { formatRelativeTime } from '@/lib/format-time'

export function RecentIncidentsList({ incidents }: { incidents: Incident[] }) {
  return (
    <section className="min-w-0" aria-labelledby="recent-incidents-title">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-panel pb-2">
        <h2 id="recent-incidents-title" className="text-base font-semibold tracking-tight">
          Recent incidents
        </h2>
        <Link
          className="inline-flex min-h-9 items-center text-sm text-accent-primary hover:underline"
          to="/incidents"
        >
          View all incidents →
        </Link>
      </header>
      {incidents.length === 0 ? (
        <div className="py-6">
          <p className="text-sm font-medium">No investigations opened</p>
          <p className="mt-2 text-sm text-text-secondary">Group related events and IOCs into a case.</p>
          <Link
            className="mt-3 inline-flex min-h-11 items-center text-sm text-accent-primary hover:underline"
            to="/incidents"
          >
            Open incidents →
          </Link>
        </div>
      ) : (
        <ul>
          {incidents.map((incident) => (
            <li key={incident.id} className="border-b border-border-subtle">
              <Link
                to={`/incidents?incident=${encodeURIComponent(incident.id)}`}
                className="block py-3 hover:bg-bg-tertiary"
              >
                <span className="block wrap-anywhere text-sm font-medium text-text-primary">
                  {incident.title}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
                  <SeverityBadge severity={incident.severity} />
                  <span className="capitalize text-text-primary">{incident.status}</span>
                  <time
                    className="ml-auto font-mono"
                    dateTime={incident.updated_at}
                    title={new Date(incident.updated_at).toLocaleString()}
                  >
                    {formatRelativeTime(incident.updated_at)}
                  </time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
