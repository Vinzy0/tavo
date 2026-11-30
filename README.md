<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero-dark.svg">
  <img src="docs/readme/hero-light.svg" alt="Tavo. Inquiry CRM for service businesses." width="100%">
</picture>
</h1>

Tavo turns service inquiries into leads and drafts replies for the business owner to review.

[**Try the live demo**](https://tavo-web-6d8p.onrender.com) · Render may take a moment to wake up.

I built this solo, from the inquiry form and owner CRM to the backend and Make workflows.

![Tavo's staging CRM showing a synthetic lead from Make, its priority, and the reply-drafting action](docs/evidence/make-complete-crm.png)

## How it works

- **Constrained AI.** Lead classification follows a JSON schema. If output fails validation, the lead stays saved and the owner can retry.
- **Human approval.** The owner reviews and sends every customer email. Drafting alone sends nothing.
- **Signed webhooks and idempotent replays.** Make verifies the HMAC signature. Replaying intake returns the original lead, and replaying its event leaves the Google Sheets row unchanged.
- **Demo safety.** The public demo uses synthetic leads and routes email to a Resend test address.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/workflow-dark.svg">
  <img src="docs/readme/workflow-light.svg" alt="Tavo saves an inquiry as a lead. AI classifies, prioritizes, and summarizes it. Tavo notifies the owner, AI drafts a reply, and the owner approves and sends it. On staging, saving the lead also triggers a signed webhook to Make, which writes to Google Sheets." width="100%">
</picture>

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
