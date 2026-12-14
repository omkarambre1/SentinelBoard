# Engineering notes

These are review priorities for SentinelBoard. The [README](README.md) describes the working product. The [workspace guide](docs/workspace.md) covers deployment.

## Decisions worth revisiting

| Decision | Benefit | Remaining limitation |
| --- | --- | --- |
| Keep the public reader independent of Supabase | A reviewer can use the same detection engine with no account or keys. | Drafts live in memory and disappear on reload. |
| Accept only recognized Windows process records for the six rules | A network record containing a process name cannot trigger a process rule just from that name. | Missing provider information or command-line auditing can leave gaps. |
| Draw parent links from process GUIDs on the same host | The three bundled cases preserve explicit links between processes. | The case tree expects complete, curated input. Imported data goes to the general lab. |
| Treat the lab as a frozen snapshot | New records cannot silently change the scope during replay. | The analyst must refresh to see recent events. |
| Export experimental Sigma drafts | Analysts can inspect the exact generated conditions. | A successful export says nothing about a particular SIEM's field mapping or performance. |

## Open work

1. **Rule evaluation.** Add labeled positive, benign and incomplete records from a separate authorized dataset. Record detection counts and manually reviewed outcomes per rule. The three training cases are deliberately selected and cannot estimate a real false-positive rate.
2. **Storage lifecycle.** Exercise failed uploads and interrupted parsing in a disposable Supabase project. Verify that cleanup cannot remove files owned by another user and document how to reconcile orphaned objects.
3. **Ingestion recovery.** Review a longer disconnection with more inserts than the visible page size. Compare the feed with the persisted event IDs before describing delivery guarantees.
4. **Integration coverage.** Browser tests simulate workspace responses. Separately verify row isolation, Storage policies, provider quotas and scheduled sync in an isolated deployment.

## Existing checks

- [Detector fixtures](src/lib/__tests__/detection-engine.test.ts) cover source recognition, literal matching and Sigma output.
- [Casebook tests](e2e/casebook.spec.ts) check the public investigation path and evidence downloads.
- [Lab tests](e2e/detection-lab.spec.ts) exercise replay, local files, rule edits, export scope and keyboard controls.
- [Workspace tests](e2e/sentinelboard.spec.ts) cover session handling and the main authenticated workflows.
- [CI](.github/workflows/ci.yml) runs the project checks on pull requests and pushes to main.
