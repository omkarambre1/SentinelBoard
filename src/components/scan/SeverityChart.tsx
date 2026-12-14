import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SeverityBadge } from '@/components/ioc/SeverityBadge'
import type { ScanFinding, Severity } from '@/types/database'

const severities: Severity[] = ['critical', 'high', 'medium', 'low', 'info']
const colorBySeverity: Record<Severity, string> = {
  critical: 'var(--severity-critical)',
  high: 'var(--severity-high)',
  medium: 'var(--severity-medium)',
  low: 'var(--severity-low)',
  info: 'var(--severity-info)',
}

export function SeverityChart({ findings }: { findings: ScanFinding[] }) {
  const totals: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 }
  for (const finding of findings) totals[finding.severity]++
  const data = [{ label: 'Findings', ...totals }]

  return (
    <section className="border-b border-border-panel pb-4" aria-label="Findings by severity">
      <h3 className="mb-1 text-sm font-semibold">Findings by severity</h3>
      {findings.length === 0 ? (
        <p className="py-2 text-xs text-text-tertiary">No findings to chart.</p>
      ) : (
        <ResponsiveContainer height={32} width="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 0, left: 0, bottom: 5 }}>
            <XAxis hide type="number" />
            <YAxis hide dataKey="label" type="category" />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
                fontSize: 12,
              }}
            />
            {severities.map((severity) => (
              <Bar
                dataKey={severity}
                fill={colorBySeverity[severity]}
                key={severity}
                stackId="severity"
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2" aria-label="Finding severity totals">
        {severities.map((severity) => (
          <span
            className="flex items-center gap-1 text-xs capitalize text-text-secondary"
            key={severity}
          >
            <SeverityBadge severity={severity} /> <span className="font-mono">{totals[severity]}</span>
          </span>
        ))}
      </div>
    </section>
  )
}
