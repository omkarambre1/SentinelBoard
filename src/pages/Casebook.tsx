import { lazy, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Download,
  FlaskConical,
  Monitor,
  UserRound,
} from 'lucide-react'
import { cases, readCase, type CaseFile, type Evidence } from '@/data/casebook'
import { DETECTION_RULES } from '@/lib/detection-engine'
import { buildHuntReport } from '@/lib/hunt-workbench'
import { downloadFile } from '@/lib/download'
import { CaseEvidence } from './CaseEvidence'
import './casebook.css'

const Lab = lazy(() =>
  import('./DetectionLabPage').then((module) => ({ default: module.DetectionLabPage })),
)
type Decision = { decision: string; rationale: string }
const blank = { decision: '', rationale: '' }

function Assessment({
  file,
  evidence,
  draft,
  edit,
}: {
  file: CaseFile
  evidence: Evidence
  draft: Decision
  edit: (change: Decision) => void
}) {
  const next = cases[(cases.indexOf(file) + 1) % cases.length]
  function download() {
    const report = buildHuntReport({
      ...evidence,
      rules: DETECTION_RULES,
      sourceLabel: 'Synthetic case · ' + evidence.name,
      assessment: draft,
    })
    downloadFile(report, file.id + '-review.md', 'text/markdown;charset=utf-8')
  }
  return (
    <section id="decision" className="case-assessment" aria-label="Triage decision">
      <div>
        <h2>Your decision</h2>

        <fieldset>
          <legend className="sr-only">Disposition</legend>
          {['Escalate', 'Investigate further', 'Close as expected'].map((action) => (
            <label key={action}>
              <input
                type="radio"
                name="decision"
                checked={draft.decision === action}
                onChange={() => edit({ ...draft, decision: action })}
              />
              {action}
            </label>
          ))}
        </fieldset>
        <label className="mb-2 block text-sm font-medium" htmlFor="rationale">
          Evidence and next steps
        </label>
        <textarea
          id="rationale"
          rows={3}
          maxLength={2000}
          placeholder="Which events support your decision? What would you check next?"
          value={draft.rationale}
          onChange={(event) => edit({ ...draft, rationale: event.target.value })}
        />
        <div className="case-report">
          <button type="button" className="case-btn" onClick={download}>
            <Download size={16} /> Export report
          </button>
          <span>Notes stay in this tab until you leave or reload.</span>
        </div>
      </div>
      <details>
        <summary>
          Compare with the case review <ChevronDown size={17} />
        </summary>
        <h3>{file.action}</h3>
        <p>{file.reasoning}</p>
        <p>
          <strong>Uncertainty</strong> {file.caveat}
        </p>
        <p>
          <strong>Next step</strong> {file.next}
        </p>
        <Link
          to={'/demo/' + next.id}
          className="mt-3 inline-flex min-h-11 items-center gap-2 text-accent-primary hover:underline"
        >
          Next case · {next.label} <ArrowRight size={15} />
        </Link>
      </details>
    </section>
  )
}

function CaseReader({ file, lab }: { file: CaseFile; lab: boolean }) {
  const evidence = useMemo(() => readCase(file), [file])
  const [selections, setSelections] = useState<Record<string, string>>({})
  const focus = selections[file.id] ?? evidence.focus
  const training = useMemo(() => ({ ...evidence, focus }), [evidence, focus])
  const [drafts, setDrafts] = useState<Record<string, Decision>>({})
  const first = evidence.events[0]
  const day = new Date(first.event_time).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  useEffect(() => {
    document.title = (lab ? 'Detection Lab' : file.label) + ' · SentinelBoard'
    window.scrollTo(0, 0)
    return () => {
      document.title = 'SentinelBoard'
    }
  }, [file, lab])

  if (lab) return <Lab key={file.id} training={training} />

  return (
    <div className="case-wrap">
      <nav className="case-switch" aria-label="Practice cases">
        {cases.map((item) => (
          <Link key={item.id} to={'/demo/' + item.id} aria-current={file === item ? 'page' : undefined}>
            {item.label}
          </Link>
        ))}
        <a className="jump-decision" href="#decision">
          Your decision <ArrowDown size={15} />
        </a>
      </nav>
      <header className="case-heading">
        <div>
          <h1>{file.title}</h1>
          <p className="case-question">{file.question}</p>
          <div className="case-meta">
            <span>
              <Monitor /> {first.hostname}
            </span>
            <span>
              <UserRound /> {evidence.user}
            </span>
            <span>
              <CalendarDays /> {day}
            </span>
          </div>
        </div>
        <div className="case-actions">
          <button
            type="button"
            className="case-btn"
            onClick={() => downloadFile(file.data, evidence.name, 'application/json')}
          >
            <Download size={16} /> Event JSON
          </button>
          <Link className="case-btn case-primary" to={`/demo/${file.id}/lab`}>
            <FlaskConical size={16} /> Open in lab
          </Link>
          <a className="mobile-decision" href="#decision">
            Decide <ArrowDown size={14} />
          </a>
        </div>
      </header>
      <CaseEvidence
        key={file.id}
        evidence={evidence}
        focus={focus}
        onPick={(id) => setSelections((prev) => ({ ...prev, [file.id]: id }))}
      />
      <Assessment
        key={'review-' + file.id}
        file={file}
        evidence={evidence}
        draft={drafts[file.id] ?? blank}
        edit={(draft) => setDrafts((prev) => ({ ...prev, [file.id]: draft }))}
      />
    </div>
  )
}

export default function Casebook({ configured, lab = false }: { configured: boolean; lab?: boolean }) {
  const { caseId = cases[0].id } = useParams()
  const file = cases.find((item) => item.id === caseId)
  if (!file) return <Navigate to="/demo" replace />
  return (
    <div className="casebook">
      <a href="#case-content" className="sr-only focus:not-sr-only">
        Skip to investigation
      </a>
      <header className="case-top" data-lab={lab}>
        <div className="case-wrap">
          <Link to="/demo" className="case-brand">
            <img src="/favicon.svg" alt="" />
            SentinelBoard
          </Link>
          {lab ? (
            <Link className="case-back" to={'/demo/' + file.id}>
              <ArrowLeft size={15} /> Back to case
            </Link>
          ) : (
            <span className="case-section">Casebook</span>
          )}
          {!lab && <span className="case-disclosure">Synthetic data</span>}
          <a
            className="case-source"
            href="https://github.com/omkarambre1/SentinelBoard"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ArrowUpRight size={15} />
          </a>
          {configured && (
            <Link className="case-enter" to="/login">
              Workspace <ArrowRight size={15} />
            </Link>
          )}
        </div>
      </header>
      <main id="case-content" tabIndex={-1}>
        <CaseReader file={file} lab={lab} />
      </main>
    </div>
  )
}
