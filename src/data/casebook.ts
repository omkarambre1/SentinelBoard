import { evaluateDetections, normalizeDetectionFields } from '@/lib/detection-engine'
import { parseHuntFile } from '@/lib/hunt-workbench'
import type { Event } from '@/types/database'
import invoice from './cases/invoice.json?raw'
import monthEnd from './cases/month-end.json?raw'
import support from './cases/support.json?raw'

export const cases = [
  {
    id: 'invoice',
    label: 'Invoice attachment',
    title: 'Word launched PowerShell',
    question: 'Would you escalate this invoice for investigation?',
    data: invoice,
    focus: '8104',
    action: 'Escalate',
    reasoning:
      'Word opened a document from Downloads. Nine seconds later it started a script in Temp. That process launched whoami and connected to an external address. These events share process identifiers, which makes the sequence stronger evidence than timing alone.',
    caveat:
      'A finance macro could launch a legitimate script. The connection record does not show what went over the wire.',
    next: 'Retrieve the original message and the script for review. Compare the script hash with approved automation and check proxy logs for this process and time.',
  },
  {
    id: 'month-end',
    label: 'Month-end export',
    title: 'A second Word alert',
    question: 'Would you handle this alert the same way as the invoice?',
    data: monthEnd,
    focus: '9242',
    action: 'Close as expected',
    reasoning:
      'The detector correctly identified Word launching PowerShell. Change CHG-2846 covers this host, operator, time window, script path and PDF helper. The execution fits an approved export.',
    caveat:
      'A familiar path cannot verify file integrity. The change record covers one workflow and cannot justify suppressing all Word alerts.',
    next: 'Attach the change record to the decision. Reopen if the script hash differs from the approved build or activity appears outside the change window.',
  },
  {
    id: 'support',
    label: 'Helpdesk session',
    title: 'Who ran whoami?',
    question: 'Is there enough evidence to attribute the session to a technician?',
    data: support,
    focus: '5114',
    action: 'Investigate further',
    reasoning:
      'A support tool launched the shell that ran whoami and systeminfo. Ticket HD-712 predates the session, but the account is shared and the ticket has no assignee.',
    caveat:
      'Routine printer troubleshooting and unauthorized discovery both fit the process tree. The ticket alone does not identify the operator.',
    next: 'Correlate the remote support session ID and sign-in logs with the support roster. Confirm the call with the requester before closing.',
  },
] as const

export type CaseFile = (typeof cases)[number]

// These paths describe the bundled, flat Sysmon fixtures only. The lab handles arbitrary imports.
export function field(event: Event, key: string) {
  const data = event.raw_data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return ''
  return String(data[key] ?? '')
}

export function filename(path = '') {
  return path.split('\\').at(-1) ?? ''
}

export function readCase(file: CaseFile) {
  const name = file.id + '.json'
  const events = parseHuntFile(file.data, name)
  const focus = events.find((event) => event.external_id === file.focus)
  if (!focus) throw new Error('Case file is missing its opening event.')
  return {
    name,
    events,
    focus: focus.id,
    matches: evaluateDetections(events),
    user: normalizeDetectionFields(focus).User,
  }
}

export type Evidence = ReturnType<typeof readCase>
