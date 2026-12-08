# FraudLens

FraudLens is a React + Express investigation workspace for examining suspicious messages, URLs, payment requests and other digital evidence. It combines local rule-based analysis, indicator extraction, source-specific threat-intelligence lookups, evidence relationships, saved investigations and PDF reporting.

## What it does

- Analyses submitted evidence locally using explainable rules. The score is an indicator score, not a probability or a verdict.
- Extracts URLs, domains, email addresses, phone numbers, crypto wallet patterns, supported IBANs, public IP addresses and MD5/SHA1/SHA256 hashes where detected.
- Checks extracted public indicators against URLhaus, AlienVault OTX, AbuseIPDB, VirusTotal, urlscan.io, ThreatFox and MalwareBazaar when the relevant API keys are configured.
- Keeps provider results separate, records each provider's status and check time, caches successful lookups, and tolerates individual provider failures.
- Searches urlscan.io's previously archived scans only. FraudLens does not submit the user's URL to a public scan service automatically.
- Saves a case only after the user explicitly chooses Save case. Saved cases can be searched, reopened, status-updated, deleted and exported as PDF.
- Defaults to a high-contrast dark theme. The header theme control switches to light mode; the preference is stored in the browser.
- Includes workspace-wide search for navigation destinations and saved cases, plus a notification panel showing provider-configuration gaps and saved-case totals.
- Includes practical Protection Centre, Response Guide and Business Security modules with actionable safety and incident-response guidance.

## Project structure

```text
fraudlens/
  index.html
  package.json
  .env.example
  src/
    App.jsx
    index.css
    investigation-intelligence.css
    main.jsx
  server/
    index.js
    server.js
    analyzer.js
    intelligence.js
    provider-intelligence.js
    radar.js
    case-store.js
    pdf-report.js
    *.test.js
    package.json
    .env.example
```

## Requirements

Node.js 20.19+ or Node.js 22+ is recommended. The frontend uses Vite, React and React Router. The API uses Express 5 and Node's built-in `fetch`.

## Local setup

Terminal 1 — frontend, from the project root:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Terminal 2 — backend:

```powershell
cd .\server
npm install
Copy-Item .env.example .env
# Edit server/.env locally and add whichever provider keys you have.
npm run dev
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:5000`

The frontend API origin is controlled by `VITE_API_URL` in the root `.env`. For production, set it to the deployed backend's HTTPS origin before building the frontend.

## Threat-intelligence providers

All credentials stay on the backend. Add keys to `server/.env`; never place them in a `VITE_` variable, frontend source, screenshots, Git history or a public ZIP.

| Provider | Environment variable | Coverage in FraudLens |
|---|---|---|
| URLhaus | `URLHAUS_AUTH_KEY` | Recent malware-distribution URLs and exact URL/hostname comparison |
| AlienVault OTX | `OTX_API_KEY` | Indicator general reports and associated public pulses for URLs, domains, IPs and file hashes |
| AbuseIPDB | `ABUSEIPDB_API_KEY` | Public IP abuse confidence and report metadata |
| VirusTotal | `VIRUSTOTAL_API_KEY` | Existing URL, domain, IP and file-hash reports; FraudLens does not submit files or URLs for scanning |
| urlscan.io | `URLSCAN_API_KEY` | Search of previously archived scans by extracted domain; no automatic public submissions |
| ThreatFox | `ABUSECH_AUTH_KEY` | Malware-related IOC matches and family context for supported extracted indicators |
| MalwareBazaar | `ABUSECH_AUTH_KEY` | Known malware sample metadata by MD5, SHA1 or SHA256 |

ThreatFox and MalwareBazaar use the same abuse.ch Auth-Key. urlscan.io searches require an API key. Providers without configured keys show as Not configured; they do not prevent local analysis or the other sources from running. Free/public API quotas, fair-use rules and commercial-use terms apply. Check each provider's current terms before deploying this as a commercial service.

### Data handling and interpretation

- Raw submitted evidence is analysed by the FraudLens backend and is not sent as a full text blob to threat-intelligence providers. Only extracted indicators supported by each provider are sent.
- Public IPs are filtered before AbuseIPDB checks. Private, loopback and reserved IPv4 ranges are excluded.
- VirusTotal and urlscan.io results may contain public information. Avoid submitting confidential indicators to services unless you have authority to do so.
- A source match is an investigative lead, not proof of fraud, ownership, intent or attribution. A no-match result is not a safety clearance.
- URLhaus is a malware-distribution feed, not a comprehensive phishing or scam feed. urlscan.io results represent previously archived scans, not a fresh scan of the submitted site.
- Rule-based scores are not probabilities. External source matches are shown separately and do not silently alter the local score.

## Frontend workspace controls

The top-bar search opens a searchable navigation panel and can locate saved cases by title, evidence preview, type or case ID. The notification panel checks backend provider configuration and displays saved-case totals. These are workspace status notices, not push notifications or real-time security alerts.

Protection Centre, Response Guide and Business Security provide static, practical guidance. They do not claim to monitor devices, block attacks or provide emergency response.

## Case storage

Case history is opt-in. The API stores records in `server/data/cases.json` on the backend host, creating the file and directory with restrictive permissions where supported. This is local single-workspace JSON storage, not an encrypted cloud database, authentication system or multi-user tenant boundary. Do not use this deployment to store highly sensitive credentials, OTPs, complete payment-card details or regulated case data. Back up the data file securely if you need to preserve cases.

## Tests

From the server directory:

```powershell
npm test
```

The suite covers rule-based analysis, indicator extraction, provider behavior, URLhaus matching, case persistence, concurrent writes and case API/report lifecycle. Provider tests use mocked responses; live provider connectivity still requires your own API keys and quota.

## API

- `GET /api/health` — service health and capabilities
- `GET /api/radar/feed` — recent URLhaus feed sample
- `GET /api/radar/overview` — URLhaus and CISA KEV overview
- `POST /api/investigations/analyze` — local analysis, dossier and optional multi-source enrichment
- `GET /api/cases?q=&status=` — list/search saved cases (`all`, `open`, `reviewed`, `closed`)
- `POST /api/cases` — explicitly save `{ content, type, result }`
- `GET /api/cases/:id` — reopen a case
- `PATCH /api/cases/:id` — update `{ status }`
- `DELETE /api/cases/:id` — permanently delete a case
- `GET /api/cases/:id/report` — download a PDF report

## Deployment notes

Deploy the Express API to a Node-compatible host and the Vite frontend to Vercel or another static host. Set the backend environment variables on the API host, set `CLIENT_URL` to the frontend origin(s), and set `VITE_API_URL` to the backend HTTPS origin in the frontend build environment. The API currently uses local JSON case storage; use a persistent disk or migrate the case store to a managed database before relying on case history in ephemeral/serverless hosting. Do not assume a serverless filesystem will persist case records.

## License and provider terms

Provider data is subject to each provider's terms, quotas, attribution and fair-use policies. This repository does not grant rights to redistribute provider datasets or malware samples.
