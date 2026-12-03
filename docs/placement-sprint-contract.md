# Website placement Sprint server contract v1

These are proposed same-origin endpoints for a future website integration. The
current website uses a browser-local preference draft and keeps paid days locked.
Existing account, report, recording and checkout endpoints keep their contracts.

## Session and access

All endpoints below require an authenticated website session mapped server-side
to the canonical account ID. Ignore user IDs and entitlement claims supplied
by the browser. Return 401 when identity cannot be verified. For authenticated
responses set Cache-Control to private, no-store. Apply CSRF protection to
cookie-authenticated writes.

| Endpoint | Request | Success |
|---|---|---|
| GET /api/placement/preferences | No body | 200 with `{"target":null,"examWindow":null}` or a saved pair |
| PUT /api/placement/preferences | `{"target":"Accenture","examWindow":"In <3 days"}` | 200 with saved pair |
| GET /api/placement/access | No body | 200 with the access object below |
| GET /api/placement/reports/{reportId} | Opaque report ID | 200 with the validated scorecard for the verified account. 404 for missing or non-owned reports. |
| POST /api/placement/rejection-audit | `{"slotId":"opaque-slot-id"}` and an Idempotency-Key header | 201 with `{"bookingId":"opaque-id","status":"booked"}`. Same key and payload returns the original booking. |

Writable targets are Accenture, TCS, Infosys, Wipro, Cognizant and Capgemini.
Reads also accept General Campus Drive for legacy records. Exam windows are
In <3 days, In 7 days and This Month. Invalid request values return 422.

### Access response

```ts
type PlacementAccessV1 = {
  version: 1;
  passStatus: "inactive" | "pending" | "failed" | "active" | "unavailable";
  day1Completed: boolean;
  unlockedPaidDays: [] | [2, 3, 4, 5, 6, 7];
  canBookRejectionAudit: boolean;
};
```

Only a server-verified, settled, INR 41100-paise purchase for the dedicated
7-Day Crash Pass product can create the account-scoped entitlement. The server
checks its start, expiry and revocation before returning active. Existing
subscriptions, browser preferences, pending payments and failed payments
grant no Sprint access. For any non-active state return an empty paid-day array.
Check access again on each protected day request. Day 1 remains free.

Day 1 completion comes from a durable, verified submission for the account
and diagnostic type. An open dialog, guest progress or browser-uploaded
completion flag cannot satisfy it. Derive booking eligibility as active pass
AND Day 1 completed. Booking rechecks both within the booking transaction,
returns 403 if either is absent, and returns 409 for an unavailable slot or an
idempotency key reused with a different payload. No existing report format
or payment flow needs to change.

## Scorecard response

```ts
type PlacementScorecardV1 = {
  version: 1;
  reportId: string;
  result:
    | { status: "pending" | "failed" | "insufficient_evidence" }
    | {
        status: "scored";
        placementReadinessScore: number;
        statusTag: "High Risk" | "Borderline" | "Hiring Ready";
        answers: Array<{
          questionId: string;
          originalTranscript: string;
          annotations: Array<{
            kind: "grammar" | "filler";
            start: number;
            end: number;
            text: string;
          }>;
          rewrite: null | {
            segments: Array<
              | { kind: "source"; start: number; end: number }
              | { kind: "connector"; text: string }
            >;
            text: string;
          };
        }>;
      };
};
```

- Validate at the server boundary and reject unknown fields. Require one
  answer for each evaluable question in its stored order and reject duplicate
  and unknown IDs. Take the original transcript from the server-authoritative
  attempt. Compare any model echo byte-for-byte and never overwrite the source.
- Require integer score 0–100. Derive the tag server-side as 0–59 High Risk,
  60–74 Borderline and 75–100 Hiring Ready. Show a text label with the progress
  bar. Show no numeric score for pending, failed or insufficient evidence.
  The score is for practice and represents no actual hiring probability.
- Annotation offsets are zero-based UTF-16 indices with exclusive ends.
  Require integer offsets, 0 <= start < end <= transcript.length, non-overlap,
  ascending order, no split surrogate pairs and exact
  `transcript.slice(start,end) === text`.
- Build rewrite text server-side from verbatim source spans and a fixed
  connector allowlist (`" "`, `", "`, `". "` and `"."`). The output preserves the same projects,
  employers, skills, ownership, outcomes, numbers and qualifiers. Reject
  rearrangements that alter attribution, polarity or certainty. If evidence
  is insufficient or factual equivalence cannot be verified, return null.
  Treat transcript and model output as untrusted text and render as text.
- Store the new versioned payload separately from legacy reports. Load it only
  on the placement scorecard. Use a server-side flag to keep the route disabled
  until verified input, validation and owner-scoped readback are available.

### Executable access policy

`supabase/functions/_shared/placement-access.ts` implements this derivation.
Run `node --test scripts/test-placement-access.mjs` with Node 24. The module
has no HTTP endpoint or database adapter. Wire it only after resolving
canonical identity and reading trusted settlement and Day 1 evidence.
The product identifier in the module is internal. Map provider identifiers
to it in the verified settlement adapter. Re-read current entitlement and
completion inside the audit booking transaction. The existing website
continues to show its locked fallback until those adapters are connected.

### Additive database implementation

Migration `20261202235000_placement_backend.sql` creates private tables and
authenticated RPCs:

- `placement_preferences_v1()` and `placement_save_preferences_v1(target_company_or_test, exam_window)`
  derive the account from Auth. Reads fall back to validated, existing
  placement metadata for that same account. Writes atomically upsert a pair.
- `placement_access_v1()` exposes only the caller’s access and ordered days.
  `placement_require_day_v1(day_number)` denies direct requests to locked
  days. The paid activity handler must call this guard before work begins.
- `placement_book_audit_v1(slot, idempotency_key)` locks evidence and the
  selected slot within the transaction. Slot and account uniqueness prevent
  duplicate bookings, and an identical retry returns the original booking
  while still eligible. A same-key request for a different slot is rejected.

Use a verified account bearer token accepted by the canonical Supabase
project. Cross-origin account handoff, real settlement ingestion, verified
Day 1 evidence, and reviewer slot provisioning must be connected before
enabling the UI. Never write demonstration values to the private tables in
production. The proposed same-origin HTTP endpoints above are not deployed.

`placement-scorecard.ts` supplies the model prompt, strict JSON Schema,
`evaluatePlacementAttempt` provider entry point, and evidence validator.
It derives readiness bands, checks delivery metrics against trusted data,
compares source text exactly and rejects invalid or overlapping UTF-16 spans.
Unreviewed paraphrases are withheld. The current safe release rule permits
verbatim or nonlexical-filler cleanup only. A production worker must supply
trusted transcripts and telemetry and connect a structured-output provider.

Run the access and scorecard tests with Node 24. The SQL integration test
requires PGlite resolvable as `@electric-sql/pglite` or through the
`PLACEMENT_PGLITE_MODULE` environment variable.

### Website preview client

Enable `VITE_PLACEMENT_PREVIEW=true` and set `VITE_PLACEMENT_PREVIEW_REF` to
the isolated project ref. The existing `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` must point to that exact project. The adapter blocks
the canonical production project and LanXgrow production hostnames. The
website's existing session is used only when it already belongs to the
isolated Auth authority. This flag does not authorize cross-domain token
exchange. Guest mode remains the default. The preview reads paid access,
but only displays verified state until protected activity routes exist.
