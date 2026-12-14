import { SeverityBadge } from '@/components/ioc/SeverityBadge'
import { Link } from 'react-router-dom'
import type { Event as SecurityEvent } from '@/types/database'
import { formatRelativeTime } from '@/lib/format-time'

export function RecentEventsList({ events }: { events: SecurityEvent[] }) {
  return (
    <section className="min-w-0" aria-labelledby="recent-events-title">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-panel pb-2">
        <h2 id="recent-events-title" className="text-base font-semibold tracking-tight">
          Recent events
        </h2>
        <Link
          className="inline-flex min-h-9 items-center text-sm text-accent-primary hover:underline"
          to="/events"
        >
          View all events →
        </Link>
      </header>
      {events.length === 0 ? (
        <div className="py-6">
          <p className="text-sm font-medium">No events recorded yet</p>
          <p className="mt-2 text-sm text-text-secondary">
            Import a JSON file to start reviewing activity.
          </p>
          <Link
            className="mt-3 inline-flex min-h-11 items-center text-sm text-accent-primary hover:underline"
            to="/events"
          >
            Open event feed →
          </Link>
          <p className="mt-3 text-sm text-text-secondary">
            No logs handy?{' '}
            <Link to="/demo" className="text-accent-primary hover:underline">
              Investigate a practice case
            </Link>{' '}
            without changing your workspace.
          </p>
        </div>
      ) : (
        <ul>
          {events.map((event) => (
            <li key={event.id} className="border-b border-border-subtle">
              <Link
                to={`/events?event=${encodeURIComponent(event.id)}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1 py-3 text-sm transition-colors hover:bg-bg-tertiary @min-[55rem]/workspace:grid-cols-[5.5rem_minmax(0,1fr)_auto]"
              >
                <SeverityBadge severity={event.severity} />
                <span className="col-span-2 row-start-2 min-w-0 @min-[55rem]/workspace:col-span-1 @min-[55rem]/workspace:col-start-2 @min-[55rem]/workspace:row-start-1">
                  <span className="block wrap-anywhere font-medium">{event.title}</span>
                  {(event.hostname || event.is_sample) && (
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
                      {event.hostname && <span className="break-all font-mono">{event.hostname}</span>}
                      {event.is_sample && <span>Sample</span>}
                    </span>
                  )}
                </span>
                <time
                  className="col-start-2 row-start-1 @min-[55rem]/workspace:col-start-3 font-mono text-xs text-text-secondary"
                  dateTime={event.event_time}
                  title={new Date(event.event_time).toLocaleString()}
                >
                  {formatRelativeTime(event.event_time)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
