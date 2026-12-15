# End-to-end test plan

## Scope

Three Playwright tests (`web/e2e/`) drive a real browser through Tavo's main user flows. They run against a throwaway local stack: PostgreSQL and the FastAPI API in Docker Compose, plus a production build of the Next.js app (`next build` + `next start`). They never touch the live Render deploy, OpenRouter or Resend.

The API unit and integration tests (`api/tests`, pytest) stay the main check for business rules. The e2e tests check that the pages, server actions, API and database work together.

## The three flows

| Test | Steps | What it asserts |
|---|---|---|
| `inquiry.spec.ts` | Customer fills in every field of `/inquiry` and presses **Send inquiry**. | The browser lands on `/inquiry/success` and shows "Inquiry received." |
| `pipeline.spec.ts` | Submits an inquiry, owner signs in at `/login`, opens **Leads**, clicks the new lead, then on **Pipeline** changes its stage from New to Contacted. | Sign-in reaches `/crm`. The lead is listed and its detail page (`/crm/leads/<id>`) shows the customer's name. After the update the page says "Status updated.", the card is in the Contacted column and gone from New. |
| `ai-reply.spec.ts` | Submits an inquiry, owner signs in, opens the lead, presses **Draft reply**, replaces the draft text, presses **Send email**. | The draft appears in the Message box. The page warns that email is in sandbox mode. After sending, it says the email was captured in the sandbox outbox for the customer's address, with no email delivered. CI then checks the API's outbox file contains the edited text. |

Each test creates its own lead with a unique name, so the tests are independent and can run in any order or in parallel.

## Test-only seams (and why)

- **Fake AI provider.** CI has no OpenRouter key. With `E2E_FAKE_AI=true`, `get_ai_provider()` in `api/app/ai.py` returns `FakeAIProvider`, which returns the same fixed classification and draft as the pytest `FakeProvider`. With the flag unset (the default everywhere else), the API uses OpenRouter exactly as before; `test_fake_ai_provider_only_when_e2e_flag_is_set` checks both cases. The flag is passed through `compose.yaml` and defaults to `false`.
- **Log email transport.** `EMAIL_TRANSPORT=log` is an existing product setting. Approved emails are written to `email-outbox.jsonl` inside the API container instead of being sent.
- **Owner account.** Seeded with the existing `python -m app.create_user` command (password piped in on stdin).

## Not tested, and why

- **Real AI output.** It is non-deterministic and needs a paid key. The prompts and schema validation are covered by pytest.
- **Real email delivery (Resend).** Sending real email from CI is unsafe. Covered by pytest with a fake email provider.
- **Demo mode, Make/Google Sheets webhooks, integrations page, workflow fields.** Not part of the three core flows. Webhooks and demo mode are covered by pytest.
- **Form validation errors, rate limits, failed AI or email.** Edge cases belong in faster pytest tests; e2e covers the happy paths.
- **Other browsers and mobile layouts.** Chromium only, to keep the suite fast.

## How to run

**Locally** (Docker running, ports 5432, 8000 and 3100 free):

```sh
# Use a separate Compose project so your own dev database is untouched.
export POSTGRES_PASSWORD=e2e-password JWT_SECRET=e2e-only-jwt-secret-at-least-32-characters \
  DATABASE_URL=postgresql+psycopg://cleanflow:e2e-password@db:5432/cleanflow \
  EMAIL_TRANSPORT=log E2E_FAKE_AI=true RATE_LIMIT_INQUIRY=1000 RATE_LIMIT_LOGIN=1000
docker compose -p tavo-e2e up --build -d db api
printf 'e2e-owner-password\n' | docker compose -p tavo-e2e exec -T api python -m app.create_user owner@example.com "E2E Owner"
cd web && npm ci && npx playwright install chromium
npm run test:e2e            # builds and starts Next.js on port 3100, then runs the tests
npx playwright show-report  # open the HTML report
docker compose -p tavo-e2e down -v   # throw the stack away
```

**In CI:** the `e2e` job in `.github/workflows/ci.yml` runs on every push and pull request with the same steps. On failure it prints the API logs and uploads the Playwright HTML report (with traces) as the `playwright-report` artifact.

## Known gaps

- The suite only proves the happy paths work end to end; it does not check visual layout or accessibility.
- A failed test is retried once in CI, so a test that fails only sometimes still passes. Look for "flaky" in the report.
- Leads from earlier local runs stay in the `tavo-e2e` database until `down -v`. The tests don't depend on an empty database.
- The default inquiry and sign-in rate limits stop repeated local runs, which is why the local command raises them. CI starts fresh each time, so it uses the defaults.
