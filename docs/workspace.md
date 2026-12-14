# Private workspace setup

The [casebook](https://sentinelboard-six.vercel.app/demo) and local Detection Lab work independently. Configure this backend for persistent data, email sign-in, IOC enrichment, event ingestion and incident tracking.

## Architecture

```mermaid
flowchart LR
  Browser[React workspace] --> Auth[Supabase Auth]
  Browser -->|User session| DB[(PostgreSQL with RLS)]
  DB -->|Event inserts| Realtime
  Realtime --> Browser
  Browser -->|Scan files| Storage[Private Storage]
  Browser -->|Indicator| Enrich[enrich-ioc]
  Enrich --> Providers[VirusTotal / AbuseIPDB / OTX]
  Enrich --> DB
  Source[External source] -->|Ingest token| Ingest[ingest-event]
  Ingest --> DB
  Cron -->|Vault credentials| Sync[sync-cisa-kev]
  Sync --> CISA[KEV catalog]
  Sync --> DB
```

## Connect a project

Start with the [local installation](../README.md#run-locally). Choose a Supabase project you control. Review the [migrations](../supabase/migrations) and the target project before applying changes, especially on an existing database.

```bash
npx supabase@latest login
npx supabase@latest link --project-ref YOUR_PROJECT_REF
npx supabase@latest db push --dry-run
npx supabase@latest db push
```

The initial migration creates the workspace tables and publishes `events` to Realtime. Subsequent migrations add incident activity, the CISA catalog and scheduled job, event ingestion, a quota timestamp fix and a policy repair for `attack_techniques`. Apply the [ATT&CK seed](../supabase/seed/attack_techniques.sql) to a fresh database for technique tagging.

Create a private Storage bucket named `scan-files`. Restrict uploads and reads to the signed-in user's own first path segment. The uploader uses `<user UUID>/<upload UUID>/<filename>`. A private bucket still needs appropriate Storage policies. Verify with two separate test accounts before storing sensitive data.

Set the following in `.env.local` for development and in the frontend host's environment for deployment. Restart Vite or rebuild after changing them.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Set the Auth Site URL to the deployed frontend origin. Allow that URL and the development origin you actually use, typically `http://localhost:5173`, for confirmation redirects. The repository includes a [Vercel rewrite](../vercel.json) for deep links.

## Optional services

Deploy only the functions you plan to use from the linked repository.

```bash
npx supabase@latest functions deploy enrich-ioc
npx supabase@latest functions deploy sync-cisa-kev
npx supabase@latest functions deploy ingest-event
npx supabase@latest functions deploy manage-ingest-token
```

| Service | Configuration | What leaves the browser |
| --- | --- | --- |
| IOC enrichment | Set `VT_API_KEY`, `ABUSEIPDB_API_KEY` and `OTX_API_KEY` in Edge Function secrets | The submitted indicator goes to the applicable providers. |
| Event ingestion | Deploy both token management and ingestion. Create a token in Settings. | A source sends records to the project's ingestion function. |
| Daily CISA KEV sync | In Vault, set `sentinelboard_project_url` to the Supabase project URL and `sentinelboard_project_secret` to the project's `default` secret API key. | The scheduled function fetches the public catalog. Scan results stay out of that request. |

The Vault secret for the scheduled job is different from the event ingestion token. Keep provider keys and privileged Supabase keys out of client variables, Git and screenshots. The KEV cache needs a successful sync before it can match findings.

VirusTotal supports IPs, domains, URLs and supported file hashes. A URL submission uses `/urls` followed by `/analyses/{id}`. AbuseIPDB checks IP addresses with a 90-day lookback. OTX supplies IP, domain and hash context. Each provider can fail or rate-limit independently. Check the query time and the provider's coverage before comparing counts.

## External event ingestion

Create a named token under **Settings → Event ingestion tokens**. Copy it once into the source's secret manager. Settings can revoke the token. The database stores a SHA-256 hash. Each token expires after 90 days and allows 60 requests per minute. One request accepts up to 100 events and 1 MB.

```http
POST https://YOUR_PROJECT_REF.supabase.co/functions/v1/ingest-event
apikey: <SUPABASE_ANON_KEY>
X-Ingest-Token: sb_ingest_<token>
Content-Type: application/json
```

JSON can be a single event, an array, or an object with an `events` array. Recognized fields include `title` or `message`, `severity`, `category`, `event_time`, `src_ip`, `dst_ip`, `hostname` and `external_id` or `event_id`. The [normalizer](../supabase/functions/_shared/ingest-events.ts) also handles selected Suricata EVE and Wazuh fields, CEF and RFC 5424 syslog.

The server assigns ownership from the token and sets the source to `webhook`. Submitted `user_id`, `source` and `is_sample` values cannot set those fields. Repeated IDs from the same token are ignored. Records without an ID use a deterministic hash of the raw event. Inspect accepted, duplicate and invalid counts in the response.

## What gets stored

| Tables | Purpose |
| --- | --- |
| `profiles` | Account profile linked to Auth |
| `events`, `event_techniques`, `attack_techniques` | Normalized events, technique tags and shared ATT&CK reference data |
| `iocs`, `ioc_enrichments` | Submitted indicators, provider status, summaries and responses |
| `scan_uploads`, `scan_findings`, `cisa_kev_entries` | File metadata, parsed findings and cached exploitation catalog |
| `incidents`, `incident_iocs`, `incident_events`, `incident_activity` | Case records, linked evidence, guided response checklists and timeline |
| `event_ingest_tokens` | Hashed ingestion credentials and quota state |

Scan Results imports Nuclei JSON/JSONL or Nmap XML up to 10 MB and stores the source file in the private bucket. The application does not launch scanners. Incident playbooks use [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final) as a reference. The analyst carries out response actions.

## Workspace views

These older local captures render public records for illustration. The event feed uses CISA's 2026.11.04 KEV catalog with NVD severity data retrieved on 6 November 2026. The technique map uses advisory AA25-022A. Neither image shows a private workspace.

[Event feed](screenshots/event-feed-cisa.jpg) · [Technique map](screenshots/attack-map-cisa.jpg) · [CISA catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) · [NVD data](https://services.nvd.nist.gov/rest/json/cves/2.0) · [CISA/FBI advisory](https://www.cisa.gov/sites/default/files/2025-02/aa25-022a-threat-actors-chained-vulnerabilities-in-ivanti-cloud-service-applications_2.pdf) · [MITRE ATT&CK](https://attack.mitre.org/)
