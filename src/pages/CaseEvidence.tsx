import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CodeXml,
  FileText,
  Globe,
  Monitor,
  Printer,
  ScrollText,
  SquareTerminal,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import type { Event } from '@/types/database'
import { field, filename, type Evidence } from '@/data/casebook'
import {
  DETECTION_RULES,
  isWindowsProcessCreationEvent,
  normalizeDetectionFields,
} from '@/lib/detection-engine'

type Selection = {
  evidence: Evidence
  selected: Event
  select: (event: Event) => void
}

function clock(event: Event) {
  return event.event_time.slice(11, 19)
}

function elapsed(first: Event, event: Event) {
  const seconds = (Date.parse(event.event_time) - Date.parse(first.event_time)) / 1000
  const minutes = Math.floor(seconds / 60)
  return minutes ? `+${minutes}m ${seconds % 60}s` : `+${seconds}s`
}

function processName(event: Event) {
  return filename(field(event, 'Image'))
}

function icon(event: Event) {
  if (event.dest_ip) return Globe
  if (event.source === 'manual') return ScrollText
  switch (processName(event).toLowerCase()) {
    case 'winword.exe':
    case 'exportpdf.exe':
      return FileText
    case 'splwow64.exe':
      return Printer
    case 'whoami.exe':
      return UserRound
    case 'support.exe':
      return Monitor
    default:
      return SquareTerminal
  }
}

function ProcessTree({ evidence, selected, select }: Selection) {
  const processes = evidence.events.filter(isWindowsProcessCreationEvent)
  const matched = (e: Event) => evidence.matches.some((match) => match.eventId === e.id)
  const childrenOf = (e: Event) =>
    processes.filter(
      (child) =>
        child.hostname === e.hostname && field(child, 'ParentProcessGuid') === field(e, 'ProcessGuid'),
    )
  const root = processes.find((e) => !field(e, 'ParentProcessGuid'))
  if (!root) return null

  function branch(event: Event) {
    const children = childrenOf(event).sort((a, b) => Number(matched(b)) - Number(matched(a)))
    const Icon = icon(event)
    const current = field(event, 'ProcessGuid') === field(selected, 'ProcessGuid')
    return (
      <li key={event.id}>
        <button
          type="button"
          className="process-node"
          aria-pressed={event.id === selected.id}
          data-related={current}
          onClick={() => select(event)}
        >
          <Icon size={19} aria-hidden />
          <span>
            <strong>{processName(event)}</strong>
            <small>PID {field(event, 'ProcessId')}</small>
          </span>
          {matched(event) && <span className="match-dot" aria-label="Rule match" role="img" />}
        </button>
        {children.length > 0 && <ul>{children.map(branch)}</ul>}
      </li>
    )
  }

  return (
    <section aria-label="Process tree">
      <div className="case-section-title">
        <h2>Process tree</h2>
        <span>
          <i className="match-dot" /> Rule match
        </span>
      </div>
      <div className="process-plot">
        <ul className="process-root">{branch(root)}</ul>
      </div>
    </section>
  )
}

function Timeline({ evidence, selected, select }: Selection) {
  const [relative, setRelative] = useState(false)
  return (
    <section id="case-timeline" aria-label="Event timeline" className="case-timeline">
      <div className="case-section-title">
        <h2>Event timeline</h2>
        <div role="group" aria-label="Timeline time format" className="case-time">
          <button type="button" aria-pressed={!relative} onClick={() => setRelative(false)}>
            UTC
          </button>
          <button
            type="button"
            aria-pressed={relative}
            onClick={() => setRelative(true)}
            title="Time since the first event"
          >
            Elapsed
          </button>
        </div>
      </div>
      <ol>
        {evidence.events.map((event) => {
          const Icon = icon(event)
          const matched = evidence.matches.some((match) => match.eventId === event.id)
          return (
            <li key={event.id}>
              <button
                type="button"
                aria-pressed={event.id === selected.id}
                onClick={() => select(event)}
              >
                <time dateTime={event.event_time} title={clock(event) + ' UTC'}>
                  {relative ? elapsed(evidence.events[0], event) : clock(event)}
                </time>
                <Icon size={16} aria-hidden />
                <span>{event.title}</span>
                {matched && (
                  <span className="match-label">
                    <i className="match-dot" /> Match
                  </span>
                )}
                <ChevronRight size={15} aria-hidden />
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function RuleEvidence({ evidence, selected }: Pick<Selection, 'evidence' | 'selected'>) {
  const matches = evidence.matches.filter((match) => match.eventId === selected.id)
  if (!matches.length)
    return (
      <section className="case-rules">
        <h3>{isWindowsProcessCreationEvent(selected) ? 'No matching rule' : 'Context only'}</h3>
        <p>
          {isWindowsProcessCreationEvent(selected)
            ? 'None of the process rules matched this record. Check the surrounding events before deciding.'
            : 'This record is outside the process creation rules. Use it to check the surrounding activity.'}
        </p>
      </section>
    )
  return matches.map((match) => {
    const rule = DETECTION_RULES.find((candidate) => candidate.id === match.ruleId)!
    return (
      <section key={rule.id} className="case-rules">
        <div className="case-section-title">
          <span className="match-label">
            <i className="match-dot" /> Rule match · {rule.level} priority
          </span>
          <a
            href={`https://attack.mitre.org/techniques/${rule.techniqueId.replace('.', '/')}/`}
            target="_blank"
            rel="noreferrer"
          >
            {rule.techniqueId} <ArrowUpRight size={14} />
          </a>
        </div>
        <h3>{rule.title}</h3>
        <ul>
          {rule.conditions.map(({ field, operator, value }) => (
            <li key={field + value}>
              <Check size={16} aria-label="Matched" />
              <span>
                <code>{field}</code> {operator === 'endswith' ? 'ends with' : operator}{' '}
                <code>{value}</code>
              </span>
            </li>
          ))}
        </ul>
      </section>
    )
  })
}

function Inspector({ selected, evidence, select }: Selection) {
  const [raw, setRaw] = useState(false)
  const fields = normalizeDetectionFields(selected)
  const id = field(selected, 'EventID')
  const guid = field(selected, 'ProcessGuid')
  const related =
    guid &&
    evidence.events.find(
      (other) =>
        other.id !== selected.id &&
        other.hostname === selected.hostname &&
        field(other, 'ProcessGuid') === guid,
    )
  return (
    <section className="case-inspector" aria-label="Event details" id="event-details" tabIndex={-1}>
      <div className="case-section-title">
        <h2>Event details</h2>
        <button className="case-raw" type="button" aria-pressed={raw} onClick={() => setRaw(!raw)}>
          <CodeXml size={16} /> {raw ? 'Summary' : 'Raw JSON'}
        </button>
      </div>
      <div className="case-detail">
        <div className="case-detail-meta">
          {id ? `Sysmon · Event ID ${id}` : 'Service desk'} <span>/</span> {clock(selected)} UTC
        </div>
        {raw ? (
          <pre tabIndex={0}>{JSON.stringify(selected.raw_data, null, 2)}</pre>
        ) : (
          <>
            <h3>{processName(selected) || selected.title}</h3>
            <p>{selected.description}</p>
            <dl>
              {fields.ParentImage && (
                <>
                  <dt>Parent</dt>
                  <dd>{filename(fields.ParentImage)}</dd>
                </>
              )}
              {fields.CommandLine && (
                <>
                  <dt>Command line</dt>
                  <dd>{fields.CommandLine}</dd>
                </>
              )}
              {selected.dest_ip && (
                <>
                  <dt>Destination</dt>
                  <dd>
                    {selected.dest_ip}:{fields.DestinationPort}
                  </dd>
                </>
              )}
              {selected.source === 'manual' && (
                <>
                  <dt>Reference</dt>
                  <dd>{selected.external_id}</dd>
                </>
              )}
            </dl>
            {related && (
              <button className="case-linked" type="button" onClick={() => select(related)}>
                <span>Same process · PID {field(related, 'ProcessId')}</span>
                <span>
                  {related.dest_ip ? 'Network event' : 'Process start'} at {clock(related)}{' '}
                  <ChevronRight size={15} />
                </span>
              </button>
            )}
            <RuleEvidence selected={selected} evidence={evidence} />
          </>
        )}
      </div>
      <a className="return-timeline" href="#case-timeline">
        ↑ Back to events
      </a>
    </section>
  )
}

export function CaseEvidence({
  evidence,
  focus,
  onPick,
}: {
  evidence: Evidence
  focus: string
  onPick: (id: string) => void
}) {
  const selected = evidence.events.find((event) => event.id === focus)!
  function select(event: Event) {
    onPick(event.id)
    const detail = document.getElementById('event-details')
    const timeline = document.getElementById('case-timeline')
    if (detail && timeline && detail.offsetTop > timeline.offsetTop) {
      detail.focus({ preventScroll: true })
      detail.scrollIntoView({ block: 'start' })
    }
  }
  const selection = { selected, select, evidence }
  return (
    <div className="case-evidence">
      <div>
        <ProcessTree {...selection} />
        <Timeline {...selection} />
      </div>
      <span role="status" className="sr-only">
        {selected.title} selected at {clock(selected)} UTC
      </span>
      <Inspector {...selection} />
    </div>
  )
}
