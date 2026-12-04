# FraudLens

FraudLens is a React + Express investigation workspace. It performs rule-based evidence analysis, enriches extracted URLs against the connected URLhaus feed, and builds an evidence-led investigation dossier.

## Case management update

- Investigations are **not stored automatically**. After an analysis completes, choose **Save case** to preserve it.
- Saved cases can be searched, reopened, moved between Open / Reviewed / Closed, deleted, and exported as PDF.
- Each saved record keeps the original evidence, the analysis/dossier snapshot, evidence-capture timestamp, created/updated timestamps, evidence type and source metadata.
- Case records are stored in `server/data/cases.json` on the machine running the API. The file and directory are created with owner-only permissions where supported.
- This is local single-workspace storage, not encrypted cloud storage, authentication, multi-user isolation, or a production database. Do not store highly sensitive credentials, OTPs, full payment-card data or other secrets in it.

## Project structure

```text
fraudlens/
  index.html
  package.json
  vite.config.js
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
    radar.js
    case-store.js
    pdf-report.js
    *.test.js
    package.json
    .env.example
```

## Setup

Use Node.js 20.19+ (Node 22 LTS recommended).

Frontend:

```powershell
npm install
npm run dev
```

Backend, in a second terminal:

```powershell
cd .\server
npm install
Copy-Item .env.example .env
# Add your URLHAUS_AUTH_KEY to server/.env locally. Never commit or share it.
npm run dev
```

The frontend expects the API at `http://localhost:5000` and Vite at `http://localhost:5173`.

## Tests

From the `server` directory:

```powershell
npm test
```

The suite covers the analyzer, intelligence dossier, case persistence, concurrent writes and case API/report lifecycle.

## API additions

- `GET /api/cases?q=&status=` — list/search cases (`all`, `open`, `reviewed`, `closed`)
- `POST /api/cases` — explicitly save `{ content, type, result }`
- `GET /api/cases/:id` — reopen a case
- `PATCH /api/cases/:id` — update `{ status }`
- `DELETE /api/cases/:id` — permanently delete a case
- `GET /api/cases/:id/report` — download a PDF report

URLhaus is a recent malware-distribution URL feed, not a general scam/phishing feed. An exact match is an investigative lead, not proof; no match is not a safety clearance.
