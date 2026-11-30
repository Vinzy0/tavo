# Tavo

<img src="docs/banner.svg" width="100%" alt="Tavo is an AI-assisted CRM. AI sorts incoming leads and drafts replies, and a person approves every email.">

Tavo turns service inquiries into leads and drafts replies for the business owner to review.

[**Try the live demo**](https://tavo-web-6d8p.onrender.com) · Render may take a moment to wake up.

I built this solo, from the inquiry form and owner CRM to the backend and Make workflows.

[Read the Tavo case study](docs/CASE_STUDY.md)

![Tavo's staging CRM showing a synthetic lead from Make, its priority, and the reply-drafting action](docs/evidence/make-complete-crm.png)

## How it works

- **Constrained AI.** Lead classification follows a JSON schema. If output fails validation, the lead stays saved and the owner can retry.
- **Human approval.** The owner reviews and sends every customer email. Drafting alone sends nothing.
- **Signed webhooks and idempotent replays.** Make verifies the HMAC signature. Replaying intake returns the original lead, and replaying its event leaves the Google Sheets row unchanged.
- **Demo safety.** The public demo uses synthetic leads and routes email to a Resend test address.

## Run locally

**Stack** · Next.js, TypeScript, FastAPI, PostgreSQL, OpenRouter, and Resend. Make and Google Sheets were verified on staging.

With Docker Compose and Node.js 22+, copy `.env.example` to `.env` and `web/.env.example` to `web/.env.local`. Set a random `JWT_SECRET` of at least 32 characters and `EMAIL_TRANSPORT=log` in `.env`. Add `OPENROUTER_API_KEY` to enable AI.

```sh
docker compose up --build -d db api
```

Once the API responds at `http://127.0.0.1:8000/api/health`, create an owner account and start the frontend.

```sh
docker compose exec api python -m app.create_user owner@example.com "Business Owner"
cd web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and sign in with the owner account.

[Local setup](docs/PHASE1_SETUP.md) · [Public demo verification](docs/VERIFICATION.md) · [Staging milestone](docs/STAGING_VERIFICATION.md) · [Make scenarios](docs/MAKE_WORKFLOWS.md)
