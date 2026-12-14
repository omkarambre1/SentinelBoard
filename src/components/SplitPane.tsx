import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'

interface SplitPaneProps {
  leftWidth?: number
  leftContent: ReactNode
  rightContent?: ReactNode
  rightEmptyState?: ReactNode
  listLabel: string
  onBack: () => void
  showDetails?: boolean
}

/** Keep the list mounted so a return from a record preserves scroll and filters. */
export function SplitPane({
  leftWidth = 350,
  leftContent,
  rightContent,
  rightEmptyState,
  listLabel,
  onBack,
  showDetails = Boolean(rightContent),
}: SplitPaneProps) {
  const back = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLElement>(null)
  const detailOpen = Boolean(showDetails && rightContent)
  const style = { '--list-width': leftWidth + 'px' } as CSSProperties

  useEffect(() => {
    if (detailOpen && back.current?.offsetWidth) back.current.focus({ preventScroll: true })
  }, [detailOpen])

  return (
    <div className="workspace-split" style={style} data-detail={detailOpen}>
      <aside
        ref={list}
        tabIndex={-1}
        className="min-w-0 overflow-y-auto bg-bg-surface"
        aria-label="List panel"
      >
        {leftContent}
      </aside>
      <section className="min-w-0 overflow-y-auto" aria-label="Detail panel">
        <button
          type="button"
          ref={back}
          className="split-back"
          onClick={() => {
            onBack()
            requestAnimationFrame(() => list.current?.focus({ preventScroll: true }))
          }}
        >
          <ArrowLeft aria-hidden size={17} /> {listLabel}
        </button>
        {rightContent ?? rightEmptyState}
      </section>
    </div>
  )
}
