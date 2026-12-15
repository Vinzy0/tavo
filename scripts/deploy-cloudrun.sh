#!/usr/bin/env bash
# Run from a clean checkout after the setup in docs/deploy-cloud-run.md.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PROJECT_ID:?Set PROJECT_ID to the billing-enabled Tavo project}"
REGION=us-central1
WEB_URL=https://tavo-web-6d8p.onrender.com
IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/tavo/api:$(git rev-parse --short HEAD)"

# Resolve secret metadata only. Pin versions so all instances use the same keys.
secrets=()
for name in DATABASE_URL JWT_SECRET OPENROUTER_API_KEY RESEND_API_KEY; do
  version=$(gcloud secrets versions describe latest --project "$PROJECT_ID" \
    --secret "$name" --format 'value(name.basename())' | tr -d '\r')
  [[ $version =~ ^[0-9]+$ ]] || { echo "Missing version for $name" >&2; exit 1; }
  secrets+=("$name=$name:$version")
done

# The default target is Render's migration runner. Never push it to Cloud Run.
docker build --target cloudrun --platform linux/amd64 --provenance=false -t "$IMAGE" api
docker push "$IMAGE"

gcloud run deploy tavo-api \
  --project "$PROJECT_ID" --region "$REGION" --image "$IMAGE" \
  --cpu 1 --memory 512Mi --cpu-throttling --no-cpu-boost --concurrency 4 \
  --min 0 --max 1 --min-instances 0 --max-instances 1 \
  --service-account "tavo-api@$PROJECT_ID.iam.gserviceaccount.com" \
  --allow-unauthenticated --no-deploy-health-check \
  --set-secrets "$(IFS=,; echo "${secrets[*]}")" \
  --set-env-vars "^|^DEMO_MODE=true|EMAIL_TRANSPORT=resend|EMAIL_FROM=Tavo Demo <onboarding@resend.dev>|OWNER_NOTIFICATION_EMAIL=delivered@resend.dev|DEMO_EMAIL_OVERRIDE=delivered@resend.dev|CRM_PUBLIC_URL=$WEB_URL|FRONTEND_ORIGIN=$WEB_URL"

url=$(gcloud run services describe tavo-api --project "$PROJECT_ID" --region "$REGION" \
  --format 'value(status.url)' | tr -d '\r')
curl -fsS --max-time 90 -w '\nFirst health request: %{time_total}s\n' "$url/api/health"
