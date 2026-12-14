import { Skeleton } from '@/components/ui/skeleton'

interface StatCardProps {
  label: string
  description?: string
  value?: number
  loading?: boolean
  error?: boolean
}

export function StatCard({
  label,
  description,
  value = 0,
  loading = false,
  error = false,
}: StatCardProps) {
  return (
    <section
      className="flex items-center justify-between gap-3 border-b border-border-subtle py-2.5"
      aria-label={label}
    >
      <div>
        <p className="text-sm">{label}</p>
        {description && <p className="mt-0.5 text-xs text-text-secondary">{description}</p>}
      </div>
      {loading ? (
        <Skeleton className="h-5 w-10 shrink-0" />
      ) : error ? (
        <p className="font-mono text-text-secondary" aria-label="Unavailable">
          —
        </p>
      ) : (
        <p className="font-mono text-base font-medium tabular-nums">{value.toLocaleString()}</p>
      )}
    </section>
  )
}
