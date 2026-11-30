# Tavo case study

I built Tavo on my own to show how a small cleaning business could handle incoming inquiries. An owner has to record each request, decide how urgent it is, and remember to follow up. I put those steps in one CRM so the owner can see who needs a reply and which jobs are booked.

[Try the live demo](https://tavo-web-6d8p.onrender.com). It may take a moment to wake up.

## From inquiry to follow-up

I built the inquiry form and owner dashboard in Next.js. FastAPI saves the lead in PostgreSQL before AI classification. The owner can see its priority and summary, move it through the sales pipeline, and generate a reply to review. On staging I also connected Make for lead intake and sent `lead.created` events through Make to Google Sheets.

## Key decisions

- **Constrain AI output.** I require classification to follow a JSON schema with allowed service categories and priority levels. The backend validates the response. If validation fails, the lead stays saved and the owner can retry.
- **Put the owner in charge of replies.** I made drafting and sending separate actions. The owner can edit the suggested reply and explicitly approve sending it.
- **Sign webhook events.** I use a shared secret to generate an HMAC signature for the original event body and its timestamp. Make checks the signature and timestamp before writing to Sheets.
- **Make repeat requests safe.** I use a stable request key so retrying intake returns the original lead. Make uses the event ID to skip a Sheets write it already completed.
- **Keep the public demo safe.** I limit the demo to synthetic inquiries and route outgoing email to a Resend test address. The Make workflows were verified separately on staging.

## What I verified

- **Public demo.** A synthetic inquiry was classified, a stage change persisted, and Resend accepted an approved reply at its test address. An identical send returned a duplicate notice. [Hosted verification](VERIFICATION.md#hosted-checks)
- **Live staging.** Both Make workflows ran with synthetic data. Replaying intake left one lead, one AI analysis, and one `lead.created` event. Replaying the signed event returned `duplicate` and left the single matching Sheets row unchanged. [Staging verification](STAGING_VERIFICATION.md)
- **Automated checks.** The offline suite passed 99 backend tests, with one optional PostgreSQL case skipped. The separate local PostgreSQL run passed 100 tests. [Verification record](VERIFICATION.md#live-integration-follow-up--2026-10-01)

## What I'd do differently

<!-- Vince: Confirm the final wording of both reflections before merging. -->

- **Persist AI jobs.** I'd record pending classification work in PostgreSQL so a worker can pick it up after a restart. Today the website intake schedules an in-process task, and Make intake processes the lead during the request. [Website intake](../api/app/main.py) · [Make intake](../api/app/integrations.py)
- **Find Sheets rows by lead ID.** I'd look up the lead ID before adding or updating a row so the workflow can find it after someone sorts the sheet. The staging workflow uses a fixed row position and requires those rows to stay in place. [Staging limits](STAGING_VERIFICATION.md#checks-and-practical-limits)
