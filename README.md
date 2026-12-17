# SentinelBoard

[**Investigate an alert**](https://sentinelboard-six.vercel.app/demo) · [Open Detection Lab](https://sentinelboard-six.vercel.app/demo/invoice/lab) · [Open workspace](https://sentinelboard-six.vercel.app/) · [Workspace setup](docs/workspace.md)

Microsoft Word opened a document, started PowerShell and triggered a high-priority rule. Would you escalate? A second workstation triggered the **same rule** during a scheduled finance export.

SentinelBoard is a browser-based tool for practicing security alert triage. Follow the process tree, check the raw Windows records, write down a decision and compare it with a case review. The three cases use synthetic data and run without an account.

[![The invoice investigation in SentinelBoard. Word starts PowerShell and a print helper. PowerShell starts whoami. The selected event shows the two fields behind the alert.](docs/screenshots/invoice-case.png)](https://sentinelboard-six.vercel.app/demo/invoice)

## Try the cases

| Investigation | What to check | Downloadable records |
| --- | --- | --- |
| [Invoice attachment](https://sentinelboard-six.vercel.app/demo/invoice) | Can you link the outbound connection to the shell using a process identifier? | [invoice.json](src/data/cases/invoice.json) |
| [Month-end export](https://sentinelboard-six.vercel.app/demo/month-end) | Does the approval cover the operator, host, script and time window? | [month-end.json](src/data/cases/month-end.json) |
| [Helpdesk session](https://sentinelboard-six.vercel.app/demo/support) | Does an unassigned ticket identify the person using a shared account? | [support.json](src/data/cases/support.json) |

In the invoice case, switch the timeline to **Elapsed**. PowerShell starts nine seconds after Word. Follow **Network event** in the details panel to see what the same process did eight seconds later. The link requires the same host and process GUID. A matching PID alone would be ambiguous.

Select **Your decision** to record your reasoning and export a Markdown report. Each case has its own draft. Export before leaving or reloading the casebook.

## Reproduce the first alert

1. Open the [invoice in Detection Lab](https://sentinelboard-six.vercel.app/demo/invoice/lab). Five events produce **two rule matches**. Four records describe process starts. The remaining record describes a connection.
2. Open **Rule studio**. The Word rule requires both `ParentImage` ending in `\WINWORD.EXE` and `Image` ending in `\powershell.exe`. The engine ignores case.
3. Change the parent value to `\EXCEL.EXE`. The Word match disappears. The separate `whoami.exe` rule still matches. Choose **Reset rule** to restore the baseline.
4. Compare the result with [the month-end case](https://sentinelboard-six.vercel.app/demo/month-end). The parent and child paths still match. Approval evidence changes how an analyst should respond.

The lab accepts [local JSON and JSONL](docs/detection-lab.md#local-file-contract), up to 500 events and 2 MB. It can replay records, filter by entity, edit rules and export experimental Sigma YAML. Its six starter rules have narrow coverage. A match alone cannot establish intent, and a lack of matches cannot establish safety.

## Run locally

Use Node.js 22.12 or newer on the 22.x line, or Node.js 24, with npm.

```bash
git clone https://github.com/omkarambre1/SentinelBoard.git
cd SentinelBoard
npm ci
npm run dev
```

Open the URL Vite prints. Without Supabase configuration, the home page opens the public casebook. With Supabase configured, it opens sign-in or your dashboard. The casebook and local lab are always available at `/demo` without an account.

## How the evidence moves

| Stage | Code | Boundary |
| --- | --- | --- |
| Read | [Case loader](src/data/casebook.ts) → [file parser](src/lib/hunt-workbench.ts) | Validate timestamps and size, preserve raw fields and original IDs. |
| Detect | [Windows detection engine](src/lib/detection-engine.ts) | Check the record source before comparing fields. Each condition must match one event. |
| Investigate | [Case reader](src/pages/CaseEvidence.tsx) · [Detection Lab](src/pages/DetectionLabPage.tsx) | The case tree joins process GUIDs on one host. The lab map shows co-occurrence, which is weaker evidence. |
| Report | [Report builder](src/lib/hunt-workbench.ts) | The case report includes your assessment and all case records. The lab export follows the replay position and filters. |

The public casebook reads bundled files. **Load local file** processes data in browser memory. The [signed-in workspace](https://sentinelboard-six.vercel.app/login) uses Supabase for persistent events, incident timelines, ATT&CK tags and saved scan results. IOC enrichment shares submitted indicators with applicable third-party providers. Use only data you have permission to share.

The client uses React, TypeScript, Vite and Tailwind. The optional backend uses Supabase Auth, PostgreSQL, Realtime, Storage and Edge Functions. [Workspace guide](docs/workspace.md) · [Detection limits](docs/detection-lab.md) · [Engineering notes](IMPROVEMENTS.md)

## Check the implementation

```bash
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit --omit=dev --audit-level=high
```

Stop any development server on port 5173 before browser tests. Playwright supplies a test configuration and intercepts workspace requests. [Casebook tests](e2e/casebook.spec.ts) exercise file round trips, case separation and mobile navigation. [Detection tests](src/lib/__tests__/detection-engine.test.ts) cover positive matches, contradictory sources and rule export. The [CI workflow](.github/workflows/ci.yml) lists the exact checks.

[MIT license](LICENSE)
