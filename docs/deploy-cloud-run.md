# Tavo API on Cloud Run

The public demo still uses Render. Cloud Run serves the same FastAPI code against the **public demo** Neon database in Singapore. Render alone runs migrations and maintains the demo account. Check that Render has applied the schema for the commit you deploy. Never use the staging database.

## One-time setup

Use Bash, Docker, curl and an authenticated Google Cloud CLI. Start in the repo root. Select the dedicated Tavo project with billing already linked. These commands leave the CLI's default project alone.

```bash
export PROJECT_ID=your-tavo-project
export CLOUDSDK_CORE_PROJECT="$PROJECT_ID"
gcloud billing projects describe "$PROJECT_ID"  # Check billingEnabled first
account=$(gcloud billing projects describe "$PROJECT_ID" --format 'value(billingAccountName.basename())' | tr -d '\r')
number=$(gcloud projects describe "$PROJECT_ID" --format 'value(projectNumber)' | tr -d '\r')
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  iam.googleapis.com secretmanager.googleapis.com billingbudgets.googleapis.com

gcloud billing budgets create --billing-account "$account" --billing-project "$PROJECT_ID" \
  --display-name tavo-cloud-run --budget-amount 1USD --filter-projects "projects/$number" \
  --threshold-rule percent=0.5 --threshold-rule percent=1.0

gcloud artifacts repositories create tavo --repository-format docker --location us-central1
gcloud artifacts repositories set-cleanup-policies tavo --location us-central1 \
  --policy scripts/cleanup-cloudrun.json --no-dry-run
gcloud auth configure-docker us-central1-docker.pkg.dev
gcloud iam service-accounts create tavo-api

for name in DATABASE_URL JWT_SECRET OPENROUTER_API_KEY RESEND_API_KEY DEMO_LOGIN_PASSWORD; do
  gcloud secrets create "$name" --replication-policy automatic
  if [[ $name != DEMO_LOGIN_PASSWORD ]]; then
    gcloud secrets add-iam-policy-binding "$name" \
      --member "serviceAccount:tavo-api@$PROJECT_ID.iam.gserviceaccount.com" \
      --role roles/secretmanager.secretAccessor
  fi
done
```

Add a version of each secret in Secret Manager using the values from Render's `tavo-api`. Use the direct Neon URL with TLS, a JWT secret of at least 32 characters and active provider keys. Keep values out of Git and shell arguments. The demo password is only for verification. The service never reads it. Demo mode disables integrations, so no worker or integration encryption key is needed.

## Deploy and verify

```bash
export PROJECT_ID=your-tavo-project
bash scripts/deploy-cloudrun.sh
```

The script pins secret versions, builds the `cloudrun` target locally and pushes one Linux AMD64 image. This target runs Uvicorn as UID 10001 on `$PORT` without Alembic files or account setup. The default Docker target preserves Render's startup command.

The first request starts the revision and checks `/api/health` with a Neon `SELECT 1`. Expect HTTP 200 and `{"status":"ok"}`. Confirm the instance started on that request in Cloud Run logs before reporting a cold start. Sign in with the existing demo account via `POST /api/auth/login` and verify `GET /api/leads` with the bearer token. Keep the password, token and response data out of logs.

Cloud Run uses request-based billing in `us-central1`, 1 vCPU, 512 MiB and zero to one instance. Concurrency is four to leave room for password hashing. Artifact Registry retains the two newest images per package after asynchronous cleanup. Monitor storage and outbound traffic, especially across regions. Free allowances are shared across the billing account. The monthly $0.50 and $1 alerts cannot stop spending.

Changing the Render web service's `API_URL` requires a separate decision. To roll back a Cloud Run change, route traffic to the previous verified revision in Cloud Run.
