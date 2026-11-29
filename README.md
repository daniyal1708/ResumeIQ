# ResumeIQ

**AI-Powered Resume Analysis, Job Matching & Career Guidance Platform**

SEL-311 Software Construction · Fall 2026 · Bahria University Islamabad (H-11 Campus) · BSE-5 (Morning)
Instructor: Engr. Saad Mazhar Khan

ResumeIQ helps job seekers upload a PDF/DOCX resume, receive an explainable quality and ATS-readiness analysis, compare it against job listings, see skill gaps with a learning roadmap, and track saved jobs and applications. Administrators manage job listings, the skill catalogue and user accounts.

> Scores are estimates, not official ATS results. ResumeIQ provides career guidance; it does not make hiring decisions.

## Status

| Stage | Status |
|---|---|
| Assignment 3: Proposal, SRS, SDS, low-fidelity prototype | Documents in [`docs/`](docs/) |
| Assignment 4: Implementation, testing, report | Planned |

## Technology

| Layer | Technology |
|---|---|
| Frontend | React, HTML5, CSS3, Tailwind CSS |
| Backend | Node.js 20+, Express REST API |
| Database | MySQL 8 |
| Document processing | PDF text extraction, Mammoth.js (DOCX) |
| Optional AI | Gemini API behind an `AIService` adapter (rule-based results never depend on it) |
| Auth | JWT (2 h), bcrypt password hashes |

## Architecture (summary)

Presentation (React) → API / Controllers (Express) → Service layer (analysis, matching, skill gap) → Repository layer (parameterized SQL) → MySQL. Full diagrams are in [`docs/SDS.pdf`](docs/SDS.pdf).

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
├── server/       (Assignment 4)
└── client/       (Assignment 4)
```

## How to run (Assignment 4 build)

Prerequisites: Node.js 20+, MySQL 8, npm.

```bash
git clone https://github.com/<github-username>/resumeiq.git
cd resumeiq
cp .env.example .env        # then fill in your own values
cd server && npm install && npm start
cd ../client && npm install && npm run dev
```

## Database setup

```bash
mysql -u <your_user> -p < database/schema.sql
mysql -u <your_user> -p resumeiq < database/seed.sql
```

`schema.sql` creates 11 tables: Users, Resumes, Skills, ResumeSkills, Jobs, JobSkills, Analyses, JobMatches, Recommendations, Applications, Notifications. `seed.sql` contains the skill catalogue only (no users or passwords).

## Key rules

- Compatibility = 60% mandatory-skill coverage + 20% optional-skill coverage + 20% experience fit.
- Application lifecycle: Saved → Applied → Interview → Offer or Rejected (Rejected only from Interview; illegal moves return HTTP 409).
- Uploads: PDF/DOCX only, max 5 MB. English resumes only.
- Every displayed score includes the reasons that produced it.

## Members

| Name | Enrollment | GitHub |
|---|---|---|
| Daniyal Ahmed | 09-131242-022 | `<github-username>` |
| `<Member 2 name>` | `<enrollment no.>` | `<github-username>` |

## Screenshots

Screenshots are added in Assignment 4 under `docs/screenshots/`.

## Git workflow

`main` always works. Each feature is built on its own branch and merged through a pull request reviewed by the other member. Commit messages describe what changed.

## Security

No passwords, API keys or compiled files are committed. Configuration is read from environment variables (see `.env.example`).
