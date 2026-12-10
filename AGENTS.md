# AGENTS.md — Event Registration and Attendance System

CPE 334 group project (Semester 1/2026), Theme 3. Team of two students, one repo, one application.
Master plan: `deliverable1-plan.md`. Current target: Deliverable 1 (Sprint 1 + baseline docs).

## What we are building
Organizers publish events with limited capacity. Participants register. Organizers view registrations; later they check people in and report attendance.
Roles: `PARTICIPANT`, `ORGANIZER` (one role per account, seeded accounts only in Sprint 1).

Sprint 1 scope (F-01..F-06): login/logout/me, organizer publishes event, browse events, participant registers, participant views own registrations, organizer views registrations of own event.
Out of scope in Sprint 1: cancellation, deadlines, check-in, attendance reports, waitlist, self-registration, password recovery.

## Stack (change only with a recorded decision)
- UI: React + TypeScript + Vite
- API: Node 22.9+ locally, Node 24 in the image and CI (D-19) + Express + TypeScript, zod validation
- DB: PostgreSQL 16 + Prisma migrations + seed script (docker-compose for local DB)
- Auth: bcrypt password hashes; server-side session (opaque token in httpOnly cookie, hash stored in a `Session` table, 1h expiry); logout deletes the session row (D-08)
- Tests: Vitest (unit), Supertest (API + real DB integration), Playwright (few E2E journeys)
- Layout: `client/`, `server/`, `docs/`, `e2e/`

## Non-negotiable rules
1. **Business rules live in the backend service layer** and, where possible, DB constraints. Never only in React.
2. **Authorization is enforced on the backend** from the session. Never trust a client-supplied user ID or role. Every protected route checks authentication, role, and ownership.
3. **Ownership:** a participant reads only their own registrations; an organizer manages and views only events they own.
4. **Capacity and duplicates:** never exceed capacity, even for concurrent requests for the last place (one transaction: lock the event row with `SELECT ... FOR UPDATE` first, then check duplicate, count ACTIVE, insert; D-10). One ACTIVE registration per participant per event (partial unique index plus service check). Prisma schema cannot declare a partial index, so it is added with raw SQL in a migration; check in Issue 3 that `prisma migrate dev` reports no drift and does not drop it.
5. **No plaintext passwords.** Never return `passwordHash`. No real secrets in Git, docs, screenshots, or PDF. Only `.env.example`; `.env` is gitignored. Demo data is synthetic.
6. **Errors** use one JSON shape: `{ "error": { "code": "...", "message": "..." } }`. Codes: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 rule conflict. No stack traces to clients.
7. **Do not weaken, skip, or delete tests to get green.** Report failed and skipped tests honestly.
8. Do not claim "all tests pass" without running the command. Evidence = command + output + tested commit hash.

## Workflow (the course requires this order, and the history is graded)
Work one bounded GitHub Issue at a time, in the order of `docs/sprints/sprint-1/issue-plan.md`.
Kanban: Backlog → Specified → Started → PR Review → Fixing → Done. Never commit on `main`. Branch names: `feature/s1-NN-topic`.
1. Read the feature contract in `docs/sprints/sprint-1/` (feature SDS, AC, STS). If it is missing or wrong, **update the contract first** and commit it alone (`docs: ...`).
2. Branch from `sprint-1-staging`: `feature/s1-NN-topic`, where NN is the Issue number (docs: `docs/s1-NN-topic`, fixes: `fix/s1-NN-topic`).
3. **TDD:** commit failing tests (red) → commit implementation (green) → refactor. Test names must contain the TEST ID, e.g. `TEST-13 AC-13 rejects registration when event is full`.
4. Run the full test suite, inspect the diff, update docs/README.
5. Open a PR into `sprint-1-staging`, linked to the Issue (FR/BR/F/AC IDs in the description). **The teammate reviews with a specific check or finding. Authors never approve their own PR.**
6. After integration and acceptance checks, open a reviewed release PR `sprint-1-staging` → `main`, then tag `v0.1.0-sprint1`. **No commits to `main` after the tag** before submission (this applies to Deliverable 1 only; Lab 5 and Lab 6 have their own rules below).
7. Keep contract revisions visible; record justified scope changes instead of silently shrinking scope.

Commit style: short imperative subject with IDs, e.g. `test(F-04): add failing capacity tests (AC-13, AC-15)`.

## ID conventions (must match across docs, code, tests, PDF)
`FR-xx`, `BR-xx`, `NFR-xx`, `D-xx` (decisions), `F-xx` (features), `AC-xx`, `TEST-xx`, `S1/S2/S3`. Never renumber; add new IDs.
Docs: `docs/srs.md`, `docs/features.md`, `docs/traceability.md`, `docs/system-sds.md`, `docs/sprints/plan.md`, `docs/sprints/sprint-1/`, `docs/evidence/`.

## Commands (fill in as they are created; keep README identical)
```bash
cp .env.example server/.env      # local placeholders
docker compose up -d db          # PostgreSQL (dev, test, E2E databases)
npm install && npm run migrate && npm run seed
npm run seed:demo                # non-destructive demo seed for a deployed database; never run `npm run seed` there (D-20)
docker compose up --build        # whole app in Docker on :3000 (needs root .env: cp .env.example .env); `docker compose up -d db` still starts only the database
npm run dev                      # server and client
npm test                         # unit + API/DB integration (uses DATABASE_URL_TEST, a separate test database, never the dev one)
npm run test:e2e                 # Playwright (uses DATABASE_URL_E2E, reset and seeded before each run)
npm run bench                    # NFR-05: empties DATABASE_URL_TEST, seeds 1,000 events, prints p95 of GET /api/events; exits 1 if p95 >= 500 ms
```

## Definition of Done
Behavior implemented · planned tests executed and meaningful · no required test skipped · teammate-reviewed PR merged to staging · integration run · README and docs current · incomplete work disclosed · evidence recorded.

## For AI agents
- Both students must understand every change. Keep diffs small and tied to one Issue; explain what you changed and why.
- Read the contract and existing tests before coding. Do not invent endpoints or fields that the contract does not list.
- Never commit, push, merge, or tag without being asked. Never approve PRs.
- Prefer the simplest implementation that satisfies the AC. No extra features, options, or abstractions.
- Record AI use for the declaration in the PDF (tool + task), no transcripts needed.
- Deliverable 1 does not need Docker packaging, CI/CD, GCP, or a demo video (Lab 5 / final).

## Lab 5 (cloud deployment and CI/CD): rules that apply only to Lab 5 work
Plan: `lab5-plan.md` (Issues #85 to #95: order in section 8, who authors and reviews in section 3a). Handout and guide: `01_SE_Lab_5_updated`, `03_Student-Guide-GCP-Deployment-and+CI+CD` (in the user's Downloads). Everything above still applies unless this section says otherwise.
- **Releases through `main` are allowed for Lab 5 only (D-17).** The tag `v0.1.0-sprint1` stays on `12dcd3c` and never moves. A Lab 5 release is a reviewed PR `lab5-staging` → `main`, then its own tag. Nobody commits directly on `main` or `lab5-staging`; both receive merges from reviewed PRs only. Only `main` deploys.
- Lab 5 Issues and PRs carry the label `lab5`. Integration branch is `lab5-staging` (D-21), not `sprint-1-staging`: branches `feature/l5-NN-topic`, `docs/l5-NN-topic`, `fix/l5-NN-topic` start from `lab5-staging` and their PRs go into `lab5-staging`. `sprint-1-staging` keeps only Sprint 1 work. Console-only work still gets an Issue, closed with a screenshot.
- Node: 22.9 or later for local development (the npm scripts use `--env-file-if-exists`, which Node 20 does not have); the Docker image and CI use Node 24 (D-19).
- Production data is never reset: the destructive `server/prisma/seed.ts` is for local, test and E2E only. Releases run `prisma migrate deploy` and the non-destructive demo seed (D-20). Migrations only add tables or columns.
- GCP is the course's shared project `cpe-se-course-2026`; the course portal created this team's resources with the prefix `s47a6b53b` (D-25, supersedes D-24). A signs in to the portal and runs the Cloud Shell deploy. Only our prefix; never another team's resources; env vars and secrets only with `--update-env-vars` / `--update-secrets`; never the old `teardown.sh`; no new resources. Agents never change billing, IAM or databases on their own, read every `gcloud` command before it runs, and never see or paste a secret, password, `DATABASE_URL` or key file. No JSON key files: Workload Identity Federation. Actions are pinned to full commit SHAs.
- The failing-check demo uses a temporary branch (for example `lab5/temp-failing-check`) and is never merged.
- New AC/TEST IDs continue the sequence (AC-52, TEST-52, ...). Same TDD order: red commit, then green commit.
- Lab 5 commands: `npm run seed:demo` (non-destructive demo seed for the deployed database, #87); `CLIENT_DIST` makes the API serve the built UI. `bash deploy/deploy.sh` (dry run; `DRY_RUN=0` on `main` deploys to the course cloud, #90) and `bash deploy/tests/test_deploy_stub.sh` (TEST-54, offline). Add each new command to the Commands section and the README when it is created.

## Lab 6 (independent UAT and defect management): rules that apply only to Lab 6 work
Plan: `lab6-plan.md`. Handout: `Lab_6_Sprint_1_UAT` (in the user's Downloads). Due 29 Nov 2026 (moved from 22 Nov). Everything above, Lab 5 rules included, still applies unless this section says otherwise.
- Integration branch is `lab6-staging` (D-26), created from `main` `04e8590`: branches `docs/l6-NN-topic` and `fix/l6-NN-topic` start from it, PRs go into it with the label `lab6`. A release is a reviewed PR `lab6-staging` → `main`, tagged `v0.1.3-lab6` (D-29); earlier tags never move.
- UAT scope is the Sprint 1 contract only (D-27). The baseline under test is `v0.1.2-lab5`, revision `s47a6b53b-00005-5l7`.
- Only the partner team can accept our release; our own testing never replaces their UAT. Never fabricate a finding, result or sign-off, never invent a defect, and never break the live release for a controlled exercise.
- UAT runs on production with synthetic demo data; never reset or reseed production (D-20, D-28). Demo passwords reach the partner only privately; documents and the PDF name account labels and roles only.
- Every accepted defect: Issue, failing test commit (RED) whose name carries the new TEST ID, fix commit (GREEN), full `npm test`, reviewed PR, CI, release, deploy, smoke check, partner retest. Tell the partner before any deploy.
## Lab 7 (software maintenance metrics and release readiness): rules that apply only to Lab 7 work
Plan: `lab7-plan.md` (Issues #132 to #140). Handout: `CPE334 Lab 7` (in the user's Downloads). Due 29 Nov 2026, same day as Lab 6 and Deliverable 2. Everything above, Lab 5 rules included, still applies unless this section says otherwise.
- Integration branch is `lab7-staging` (D-31), created from `main` `502d2a6` (tag `v0.1.3-lab6`): branches `docs/l7-NN-topic`, `feature/l7-NN-topic` and `fix/l7-NN-topic` start from it, PRs go into it with the label `lab7`. A release is a reviewed PR `lab7-staging` → `main`, tagged `v0.2.0-lab7`; earlier tags never move. The release and deploy wait for the partner's Lab 6 retest (L6-07 #126) or the 29 Nov 12:00 fallback (D-31).
- Lab 7 work never goes into a Lab 6 or Sprint 2 PR, and the Lab 7 PDF holds its own complete evidence.
- The one change is CR-01 (BR-10, `TIME_CONFLICT`). Order is fixed and graded: change request and revised contract reviewed and merged, then a red test commit run on the pre-change code, then the implementation commit (green). A red caused by a compile error or a broken fixture does not count.
- IDs continue from BR-10, AC-57 to AC-61, TEST-57 to TEST-61; further Lab 7 IDs take the next free number. AC-56/TEST-56, AC-62 to AC-72 and D-26 to D-29 belong to Lab 6.
- Existing data is never migrated or cancelled for CR-01; production is never reset (D-20). Post-deployment checks use uniquely named synthetic events.

## Deliverable 2 (Sprint 2 completion and Sprint 3 progress): rules that apply to Sprint 2/3 work
Plan: `deliverable2-plan.md` (Issues S2-00 to S3-04, decisions D-32 to D-38). Handout: `project_deliverable_2_v1` (in the user's Downloads). Everything above still applies.
- Sprint 2 integrates on `sprint-2-staging` and releases to `main` as `v0.3.0-sprint2`; Sprint 3 progress integrates on `sprint-3-staging` and the D2 candidate is `v0.4.0-rc1` (D-32). Branches `feature/s2-NN-topic` / `feature/s3-NN-topic` (also `docs/`, `fix/`); labels `sprint-2`, `sprint-3`. Lab work stays in its own Issues and PRs.
- The rules in D-33 to D-38 go into the feature contracts before any test; do not invent other rules in code. Contract PR merged first, then a red commit, then green.
- Migrations only add (D-20): new enum values, nullable columns, new tables. Production data is never reset.
- New AC/TEST IDs continue from AC-73 / TEST-73.
- An unfinished Sprint 2 feature is reported as incomplete in the Sprint 2 completion table; it is never moved to Sprint 3 to look complete.
