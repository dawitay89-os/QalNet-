# QalNet Professionalization Recommendations

Prioritized, actionable recommendations based on a full-stack audit of the monorepo (backend, web, infra). Each item lists the evidence and the fix. Items are ordered by risk: **P0 = act immediately**, then descending priority.

---

## P0 — Critical Security (do today)

### 1. Live database credential committed to git
- **Evidence:** `apps/backend/.env.neon-backup` is tracked by `git ls-files` and contains a working Neon connection string (`postgresql://neondb_owner:<password>@ep-shy-unit-....neon.tech/neondb`) with the real password inline. The file even says *"Never commit this file to git."*
- **Impact:** Anyone with repo access (or a future public leak) has direct production-database access, bypassing every application control.
- **Fix (in order):**
  1. Rotate the Neon password **now** (Neon console → reset role password).
  2. Delete the file from the working tree and add `*.env.*` / `.env*` patterns to `.gitignore` (keep explicit allowlist for `.env.example`).
  3. Purge it from history with `git filter-repo` (or BFG), then force-push and have all clones re-created. Rotating alone is not enough if backups/forks persist; purging alone is not enough without rotation — do both.
  4. Audit Neon access logs for unknown IPs in the meantime.

### 2. Universal OTP backdoor can be live in production
- **Evidence:** `apps/backend/src/modules/auth/auth.service.ts:411–418` accepts hardcoded dev OTP `818959` for *any phone number* whenever `NODE_ENV !== 'production'`. Meanwhile `ecosystem.config.cjs` deliberately runs the PM2-served backend with `NODE_ENV=development` (to avoid VaultConfig requiring AWS Secrets Manager).
- **Impact:** The publicly served instance likely accepts a universal login code for any account — full account takeover on a financial platform.
- **Fix:**
  - Run PM2 backend with `NODE_ENV=production`; provide secrets via AWS Secrets Manager or a local vault fallback that does not depend on `NODE_ENV`.
  - Gate the dev OTP behind an explicit env flag (`ENABLE_DEV_OTP=true`) that defaults to false and is ignored when `NODE_ENV=production`. Never commit a default value for it; remove `DEV_OTP` from `.env.example`.
  - Remove hardcoded default admin phone/email in `auth.service.ts:59–60`; derive from env with no guessable fallback.

### 3. Stray binary/temp files tracked in the repo
- **Evidence:** `dump.rdb` (Redis snapshot) and `temp_check.txt` are git-tracked; `dev.log` sits untracked at root.
- **Fix:** `git rm --cached dump.rdb temp_check.txt`, delete locally, extend `.gitignore` (`*.rdb`, `*.log`, `temp_*`, `tmp/`).

---

## P1 — Security Hardening (this week)

### Backend API surface
| Gap | Evidence | Fix |
|---|---|---|
| No HTTP security headers | `helmet` absent from deps | Add `helmet`, register in `main.ts` |
| No rate limiting | no `@nestjs/throttler` | Add throttler; strict limits on `/auth/*` (login, OTP send, forgot-pin) and payment endpoints; global sane default |
| Webhook signature compare is not timing-safe | `payments.service.ts:855`, `chapa.provider.ts:142` use `!==` | Use `crypto.timingSafeEqual` on equal-length buffers |
| Webhook raw body likely unavailable | `NestFactory.create` lacks `rawBody: true` (`main.ts:57`); controller falls back to `Buffer.from(JSON.stringify(dto))` (`payments.controller.ts:114`) | Enable `rawBody: true`, verify HMAC over the true raw bytes; keep JSON parse fallback disabled for signed routes |
| Telebirr verify failure falls back to trusting webhook | `telebirr.provider.ts:143` | Fail closed: mark webhook `needs_review`, never credit on verification error |
| Startup auto-DDL migrations | `database.config.ts:250–298` runs idempotent DDL on boot | Disable `autoMigrate` outside dev; adopt ordered migration runner (node-pg-migrate/dbmate) matching `database/migrations/001–009` |

### Frontend
| Gap | Evidence | Fix |
|---|---|---|
| Tokens in localStorage | `AuthContext.tsx` stores access+refresh+user in `localStorage` (XSS-exposed) | Keep tokens in HttpOnly, Secure, SameSite cookies (refresh already uses one); hold user profile only in memory/context |
| Wildcard image hosts | `next.config.ts`: `images.remotePatterns hostname: '**'` | Enumerate the exact CDNs used |
| No security headers | none configured | Add CSP, HSTS, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` via `headers()` in `next.config.ts` |
| Client-side PIN padding hack | `padPin()` transforms 6-digit PINs into DTO-compliant passwords symmetrically in the browser | Move password-policy shaping server-side; accept the PIN format the API defines |

---

## P2 — Reliability & Engineering Practices (this month)

1. **Add CI (currently none).** `.github/` does not exist, yet `npm run ci` (lint + type-check + test + build) already works locally. Create `.github/workflows/ci.yml` running `npm ci && npm run ci` on PRs; add Dependabot config. Block merges on red CI.
2. **Fix the broken e2e script.** Backend `test:e2e` points at nonexistent `test/jest-e2e.json`. Either add a minimal supertest e2e suite (auth flow → create equb → wallet deposit) or delete the script until real tests exist.
3. **Wire up the logging interceptor.** `common/interceptors/logging.interceptor.ts` exists but is registered nowhere. Register globally, replace the 11 scattered `console.*` calls (`database.config.ts`, `main.ts`) and consider structured logging (pino/nestjs-pino) with request IDs matching the exception filter's correlation ID.
4. **Environment parity.** Document one canonical port map (docs conflict: README says 4000, FILE_STRUCTURE.md says 3000, code default 4000). Add `.nvmrc` mirroring `engines.node`.
5. **Commit hygiene.** Recent history: "update", "updation", "upadete". Adopt Conventional Commits (`feat:`, `fix:`, `chore:`…) and enforce with a commit-msg hook or CI check.
6. **Dependency health.** Add `npm audit`/Dependabot to CI; the `overrides` block pinning `js-yaml ^5.2.3` for `@nestjs/swagger` deserves a comment explaining why it exists.

---

## P3 — Code Quality & Cleanup (this month)

1. **Delete dead/duplicate frontend code** (all confirmed unused — live flow is `AuthModal` → `AuthModalTabs/*`):
   - `RegistrationForm` exists **three times**: `app/components/RegistrationForm.tsx`, `app/components/auth/RegistrationForm.tsx`, `app/components/auth/RegistrationFormRefactored.tsx`
   - Unused pairs: `ForgotPinForm(+Refactored)`, `GuestOverview(+Refactored)`, `LoginForm`
   - Duplicate `EqubCard` in both `components/dashboard/` and `components/equb/`
   - Deprecated `services/authService.ts` stub (historically stored plaintext PINs — worth confirming no old builds reference it, then removing)
2. **Restructure the web app.** All source (components, services, hooks, context, lib, utils) currently lives *inside* `src/app/`, mixing App Router routes with library code. Move non-route folders to `src/components`, `src/services`, etc.
3. **Regenerate `FILE_STRUCTURE.md`** — it documents paths that don't exist and misses ones that do (it's explicitly meant to be kept in sync). Better: replace with an architecture diagram + let tooling (`tree`) generate snapshots on demand.
4. **Upgrade i18n.** Current hand-rolled `i18n/config.ts` + flat dictionary covers marketing strings only while UI copy claims WCAG-compliant 4-language support. Adopt `next-intl` with `[locale]` routing before adding Amharic/Oromifa/Tigrinya content at scale.

---

## P4 — Professional Polish & Governance (next quarter)

1. Add **LICENSE**, **CONTRIBUTING.md**, **CODEOWNERS**, and a **CHANGELOG** (or automated release notes via releases/tags).
2. **Versioning & releases:** tag releases, keep `package.json` version in sync, consider changesets.
3. **Observability:** health/readiness endpoints (`/api/health`), error tracking (Sentry), uptime monitoring for the PM2 processes; PM2 startup persistence documented in README already — add Windows Task Scheduler step-by-step.
4. **Docs:** API reference is served by Swagger in dev only; publish generated OpenAPI spec artifacts so frontend/mobile consumers can codegen against it.
5. **Shared types depth:** backend imports only `JwtPayload` from `@qalnet/shared-types`; route response DTOs through it so frontend types can't drift from API contracts.

---

## Suggested order of execution

| Phase | Items | Outcome |
|---|---|---|
| Day 0 | P0.1 rotate + purge credentials, P0.2 kill OTP backdoor + fix PM2 NODE_ENV, P0.3 untrack junk files | No known live compromise path |
| Week 1 | P1 all (helmet, throttler, timing-safe + raw-body webhooks, cookie tokens, headers) | Defensible security baseline |
| Weeks 2–3 | P2 (CI first, then logging, migrations strategy) | Every change gated by green pipeline |
| Week 4 | P3 cleanup + structure | Smaller, honest codebase |
| Ongoing | P4 governance | Team-ready repository |

---

*Generated from audit findings on 2026-08-24. Re-run the audit after each phase and update this document.*
