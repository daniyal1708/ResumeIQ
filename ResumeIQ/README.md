# ResumeIQ

**Resume analysis and career guidance for job seekers**

SEL-311 Software Construction · Fall 2026 · Bahria University Islamabad (H-11 Campus) · BSE-5 (Morning)
Instructor: Engr. Saad Mazhar Khan

ResumeIQ turns a PDF or DOCX resume into an explainable quality and ATS-readiness report, resume-informed career directions, and suggested skills to develop. It is an educational MVP; recommendations are not verified vacancies or hiring decisions.

> Scores are estimates, not official ATS results. Users should verify career and resume guidance before relying on it.

## Status

| Stage | Status |
|---|---|
| Assignment 3: Proposal, SRS, SDS, low-fidelity prototype | Documents in [`docs/`](docs/) |
| Application | Implemented; automated tests and production build are available |
| Public hosting | Railway deployment configuration included; requires a hosting account and production secrets |

## Technology

| Layer | Technology |
|---|---|
| Frontend | React, HTML5, CSS3, Tailwind CSS |
| Backend | Node.js 22+, Express REST API |
| Database | MySQL 8; local JSON fallback for development only |
| Document processing | PDF text extraction, Mammoth.js (DOCX) |
| Optional AI | Gemini API behind an `AIService` adapter (rule-based results never depend on it) |
| Auth | JWT (2 h), bcrypt password hashes |

## Architecture (summary)

The React client communicates with the Express API. The API uses service and repository layers, MySQL for production data, and an optional Gemini integration for resume-informed guidance. In production, Express also serves the built client so the browser and API share one origin.

## Repository structure

```
resumeiq/
├── README.md
├── PROGRESS_LOG.md
├── .gitignore
├── .env.example
├── docs/
│   ├── Project-Proposal.pdf
│   ├── SRS.pdf
│   ├── SDS.pdf
│   ├── Low-Fidelity-Prototype.pdf
│   ├── UML-Diagrams.pdf
│   ├── sketches/
│   └── diagrams/
├── database/
│   ├── schema.sql
│   └── seed.sql
├── Dockerfile
├── railway.json
├── DEPLOYMENT.md
├── server/       (Assignment 4)
└── client/       (Assignment 4)
```

## Run locally

Prerequisites: Node.js 22+ and npm. MySQL 8 is optional for local development; if it is unavailable, the server uses its local JSON development store.

```powershell
Copy-Item .env.example server/.env
npm --prefix server install
npm --prefix client install
npm run dev
```

The combined development app is available at `http://localhost:5173`; the API health endpoint is `http://localhost:5000/api/health`. The local seed creates demo accounts and sample data only outside production.

Gemini-powered guidance is optional. To enable it, create a key in [Google AI Studio](https://aistudio.google.com/apikey), set `GEMINI_API_KEY` in `server/.env`, and restart `npm run dev`. Keep the key server-side; never add it to the client or commit it. Without a key, the app continues to provide skill-based and rule-based guidance.

For a MySQL development database, set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `server/.env`. The development account must be able to create the database and tables.

Useful checks from the repository root:

```powershell
npm run build
npm test
```

## Deploy

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the Railway setup, required environment variables, MySQL references, persistent resume storage, and production administrator bootstrap. The deployment requires a Railway account; it is not publicly hosted by this repository.

## Key rules

- Career suggestions are inferred from resume evidence and are not job listings.
- Uploads: PDF/DOCX only, max 5 MB. English resumes only.
- Every displayed score includes the reasons that produced it.

## Author

| Name | Enrollment | GitHub |
|---|---|---|
| Daniyal Ahmed | 09-131242-022 | [daniyal1708](https://github.com/daniyal1708) |

Solo project (approved by the instructor).

## Screenshots

Screenshots are added in Assignment 4 under `docs/screenshots/`.

## Git workflow

`main` always works. Each feature is built on its own branch and merged through a pull request. Commit messages describe what changed.

## Security

Never commit `.env` files, API keys, uploaded resumes, or database files. Production requires a unique `JWT_SECRET`, a reachable MySQL database, and persistent upload storage. Production does not create demo users. See [DEPLOYMENT.md](./DEPLOYMENT.md) before accepting real resumes; hosting configuration alone does not establish legal privacy-policy or compliance requirements.
