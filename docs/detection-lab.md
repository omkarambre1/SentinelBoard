# Detection Lab

[Start with the invoice](https://sentinelboard-six.vercel.app/demo/invoice/lab) without signing in. Use **Load local file** to try your own records or **Restore case file** to bring back the bundled file. Rule edits remain in effect until reset or until you leave the lab.

For a private workspace, sign in and open [Detection Lab](https://sentinelboard-six.vercel.app/detections) in the sidebar.

Use the lab to inspect evidence, test a detection hypothesis and export a draft for review. It does not launch commands, change events, tag techniques automatically, or run response actions.

## Investigate

1. Start with the latest 500 workspace events, or choose **Load local file**. Local files are held in memory in the current tab and are not uploaded to Supabase.
2. Use **Timeline replay** to step through events in timestamp order. Each tick represents a record. Tall amber ticks mark replayed events with at least one match. The spacing shows event order. To compare actual time gaps in a bundled case, choose **Elapsed** in its casebook timeline.
3. Search observations or enable **Matches only**. Select an event to see its raw fields and matched conditions. Select a rule name to edit it in **Rule studio**.
4. Select a host or IP in the evidence map below the events. A line means both entities appeared in the same record. It cannot establish causality.
5. Choose **Export investigation**. The Markdown brief contains only events in the current filtered and replayed view, with identifiers, timestamps, provenance, and match reasons.

Workspace analysis is an explicitly refreshed snapshot. Refresh to pick up new telemetry. The map displays up to six hosts and six IP addresses ranked by event count, while all loaded events remain searchable. Times are displayed in UTC.

## Test a hypothesis

The six starter rules cover these observations.

| Observation | ATT&CK hypothesis | Important context |
| --- | --- | --- |
| Word spawning Windows PowerShell | T1059.001 | Authorized document automation can match. |
| PowerShell with the full `-EncodedCommand` switch | T1059.001 | Abbreviated or differently spaced switches are outside this narrow rule. |
| `schtasks.exe` task creation | T1053.005 | Installers and administrators also create tasks. |
| `whoami.exe` execution | T1033 | Common in legitimate troubleshooting. |
| Certutil URL cache activity | T1105 | Process creation alone does not establish a transfer. |
| Vssadmin shadow-copy deletion request | T1490 | A command line does not establish success or malicious intent. |

Rules require Windows process creation telemetry from Sysmon Event ID 1, Security Event ID 4688, or a record explicitly declaring `logsource.product: windows` and `logsource.category: process_creation`. Supported field layouts include common Sysmon, Windows EventData, and Wazuh `data.win` payloads. A title mentioning PowerShell is insufficient. Contradictory provider/channel metadata is rejected.

**Eligible telemetry** counts events recognized as Windows process creation. Individual rules also require their condition fields. Missing fields do not match. A zero-match result is not a clean bill of health.

## Tune and export

Open **Rule studio** to choose a hypothesis and edit field/operator/value conditions. Conditions are combined with AND and compared case-insensitively. The supported operators are literal `equals`, `contains`, and `endswith`. Characters like `*` and `?` in input are literal characters, not wildcards.

Changing the logic creates a custom draft with a new UUID, neutral title/description, informational severity, and no inherited ATT&CK tags. Give it a descriptive title and explain its intent. **Reset rule** restores the bundled version.

**Export Sigma draft** writes the same supported conditions as YAML selections joined with AND. Literal wildcard characters and backslashes are escaped for Sigma, and untrusted values are safely quoted for YAML. Exports have `status: experimental`.

Sigma is a rule format, not a deployed SIEM query. Review false positives and source coverage, then convert and test against the target backend's field mappings and pipeline. The lab does not parse arbitrary Sigma files, compile SPL/KQL/EQL, or validate production detection effectiveness. See the [official Sigma specification](https://sigmahq.io/sigma-specification/specification/sigma-rules-specification.html) and [processing pipelines](https://sigmahq.io/docs/digging-deeper/pipelines).

Rules and local files reset on reload. Download the rule and investigation brief before leaving the tab.

## Local file contract

Choose a JSON array, a single event, an object with an `events` array, or JSONL. The limits are **2 MB and 500 events**. Use SentinelBoard event objects with a nonempty `title` (at most 200 characters) and a valid ISO 8601 `event_time` including a timezone. Vendor logs must be wrapped or normalized into this envelope.

Optional fields include `source`, `severity`, `category`, `hostname`, `source_ip`, `dest_ip`, `raw_data`, `id`, `external_id`, and `is_sample`. Supported sources and categories are the same as the event importer. Missing source/severity default to `manual`/`info`. Explicit invalid fields reject the file rather than silently discarding evidence. The original raw payload and explicit sample marker are preserved.

Local IDs identify rows within a file. They provide no cryptographic integrity check. Original identifiers are retained when supplied. No bundled telemetry is inserted into a workspace by this feature.

## Implementation details

- The **evidence map** joins hostnames and IPs that appear in one event. Nodes and edges retain the supporting event IDs.
- **Detection** checks the log source and normalized fields against all conditions in a rule. Match reasons retain the observed values.
- **Replay** limits the snapshot by time. Entity selections stay tied to the full snapshot so rewinding cannot silently widen a filter.
- **Export** uses the visible events and their match reasons. The evaluator and Sigma generator read the same rule objects.
- **Workspace access** requires a session. Local files are parsed in memory and evidence is rendered as text.
