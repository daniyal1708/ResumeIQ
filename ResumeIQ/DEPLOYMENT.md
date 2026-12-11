# Railway deployment

ResumeIQ is configured as one Docker-based Railway web service with a Railway MySQL service. The web service serves both the React app and `/api`, while MySQL stores accounts and analysis data. A Railway volume keeps uploaded resume files across app restarts.

## Before you start

- Create a Railway account and a project connected to this repository.
- Add a MySQL service to the project.
- Add a persistent volume to the web service and mount it at `/data`.
- Use one web-service replica while resume files are stored on a single volume.

Railway billing and resource limits depend on your account and plan. Review them before making the site public.

## Configure the app service

The repository root contains a `Dockerfile` and `railway.json`. Configure the app service to build from the repository root and use the Dockerfile. Generate the public domain in Railway before setting `CLIENT_URL`.

Add these variables to the web service. In the database references below, replace `MySQL` with the exact Railway service name if yours differs.

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DB_HOST` | `${{MySQL.MYSQLHOST}}` |
| `DB_PORT` | `${{MySQL.MYSQLPORT}}` |
| `DB_USER` | `${{MySQL.MYSQLUSER}}` |
| `DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
| `DB_NAME` | `${{MySQL.MYSQLDATABASE}}` |
| `JWT_SECRET` | A private random value with at least 32 characters |
| `CLIENT_URL` | `https://` followed by the app's Railway public domain |
| `UPLOAD_DIR` | `/data/uploads` |
| `MAX_UPLOAD_MB` | `5` |
| `INITIAL_ADMIN_EMAIL` | The email for the first platform administrator |
| `INITIAL_ADMIN_PASSWORD` | A unique password with at least 12 characters |
| `INITIAL_ADMIN_NAME` | The administrator's display name |
| `GEMINI_API_KEY` | Optional; set a private Google AI Studio key for Gemini role guidance, skill-gap diagnostics, resume suggestions, and ATS rebuilding |

Generate a secret locally with Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Treat all passwords and API keys as secrets: enter them in Railway's variable manager, not in source files or chat. Do not set `VITE_API_BASE_URL` for the standard single-origin deployment; the app defaults to `/api`.

On the first successful production start, ResumeIQ creates the schema if it is missing, adds the skill catalogue, and creates the administrator only when both `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` are set. It does not create demo users or sample jobs in production. After confirming the admin can sign in, remove both `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` from the service variables.

## Verify the deployment

1. Wait for the Railway health check at `/api/health` to pass.
2. Open the public domain and create a seeker account.
3. Upload a non-sensitive test PDF or DOCX and confirm the analysis completes.
4. Restart or redeploy the service and confirm the test resume is still listed and downloadable.
5. Confirm the administrator can sign in and that demo credentials are not shown.
6. Configure database and volume backups before inviting real users.

The health endpoint reports service and AI configuration status; do not expose credentials in client-side environment variables. Gemini is optional. When configured, ResumeIQ sends a contact-redacted resume excerpt to Google's Gemini service for recommendations and ATS rebuilding. For local development, set `GEMINI_API_KEY` in `server/.env`; the checked-in examples intentionally leave its value blank.

## Important launch limitations

- Resume files contain personal data. Before inviting real users, publish a privacy notice explaining storage, retention, deletion, and optional AI processing; choose retention and backup policies appropriate to your users and jurisdiction.
- The volume-backed upload setup is for a single web-service instance. Add private object storage and update file handling before scaling to multiple instances.
- A successful deployment is not a security, privacy, accessibility, or legal compliance audit. Review those requirements before using real client data.
