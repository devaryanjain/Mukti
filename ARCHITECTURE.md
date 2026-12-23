# Architecture

## Phase 3 additions

community.py registers routes in the existing FastAPI app. The staff dependency provides a transaction and authenticated actor. Community management adds an explicit administrator check. Member cookies use a separate token table and server-side expiry. Payment proofs are linked through private media metadata. Draft images and proofs require different authorized routes. Public posts and their images use the public_posts view, which also enforces album visibility. A suspended member's old QR is invalidated. Imports revalidate the complete file inside the commit transaction.

Published title matching at /api/chat is separate from the reproducible file-based model benchmark. Only selected published kinds are eligible. Sheets integration has no configured client or runtime endpoint. See [operational boundaries](docs/PHASE3.md).

## Local boundaries
Hostnames are restricted to localhost and 127.0.0.1. Application pages use a same-origin content security policy. The framework's interactive API documentation is exempt so its default assets can load. Browser writes must originate on the same origin. Login rechecks the password hash before issuing a session. Confirmation fields require boolean true. Non-blood cases and non-donor registrations discard structured blood groups. Free text can still contain sensitive information. Use fictional data only.

Retrieval skips malformed sections and later duplicate titles. A hybrid miss can use one exact concept-title match. Certain unverified lookup topics are refused before model access. See docs/STUDY.md. GET /health checks database readiness only.
One FastAPI process serves static browser modules and JSON on a shared origin. Plain JavaScript avoids a build step. SQLite keeps the Windows demo portable. HTTP inference adapters isolate optional heavyweight models. See schema.sql for the executable schema and /docs for OpenAPI.

## Data and invariants
Branches own requests, resources, registrations and plots. Staff reference a branch and volunteers also reference one unique resource. Passwords use individually salted PBKDF2-HMAC-SHA256 (600,000 rounds). Sessions are random opaque cookies backed by expiring digests. The public tracking token is separately hashed.

Submitted → review → verified → assigned → active → completed. Cancellation is possible before completion. Each transition appends history. A write transaction acquires a SQLite reservation before checking scope and state. A partial unique index prevents two live allocations per resource. Terminal transitions release resources and retain assignment history. Administrative writes record actor and subject. UTC timestamps are used throughout.

Recommendations require exact branch, availability and either matching equipment or a volunteer. Duplicate score 0.8 means same phone and service, 1.0 adds same branch. These are flags for people, not calibrated probabilities. Same-group donor registration matches require coordinator verification and availability. Plot stewardship records responsibility without booking a dispatch.

## Limits
Single-process rate limiting and in-memory retrieval suit small demos. The dashboard currently loads all scoped records. Use paginated queries, centralized throttling, TLS, backups, retention and erasure policies, incident review and role auditing before field use. SQLite is plaintext at rest. Move to PostgreSQL with versioned migrations, row locks and the same partial uniqueness invariant before scaling writers. Adding tables is idempotent on startup. Changes to existing columns require an explicit migration.
