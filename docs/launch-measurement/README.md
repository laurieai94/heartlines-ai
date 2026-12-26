# Launch measurement and /admin/growth

Prepared in a draft on 26 December 2026. **Nothing here is live.** No database change was
applied, no function was deployed, nothing was published, and every check used made-up data.

## What it does

heartlines keeps its own small count of how the launch is going and shows it, as totals only,
to admins at `/admin/growth` (linked from the admin dashboard as "Launch growth").

| Step | Where it is counted | What is kept |
| --- | --- | --- |
| /ig visit, button tap | browser, only with analytics allowed | a random visit id, the day, campaign labels |
| Sign-up | browser asks once; the database checks the account is under 24 hours old | sign-up day, campaign labels |
| Profile finished | browser sends the fact only | a time |
| Exchange, first exchange, activation, 5 exchanges, free limit, active day | chat function, right after the allowance is counted for a reply Kai returned | counters and times |
| Paid, monthly plan value | read from the existing `subscribers` table when the totals are built | nothing new |

- **Activation** = the first time a member completes a second exchange in one sitting (no gap
  over 30 minutes). Counted once per member. The page compares the all-time count with a goal
  of **30** (`ACTIVATION_TARGET` in `src/lib/growth.ts`).
- **Campaign labels**: `utm_source`, `utm_medium`, `utm_campaign` (short lowercase tokens) and
  `utm_content`, kept only when it is a neutral code such as `c01`. They are remembered on the
  device for 7 days and attached to the sign-up. Example link:
  `https://heartlines.ai/ig?utm_source=instagram&utm_medium=paid_social&utm_campaign=launch&utm_content=c01`
- **Spend** for c01 to c03 is typed in on the page. Nothing is connected to Meta.

## Privacy rules built in

- Every browser call checks `src/lib/consent.ts` first. No consent: nothing is stored on the
  device and nothing is sent.
- Turning analytics off forgets the campaign on the device and deletes the member's
  measurement rows. The chat function only counts members who have a row, so it stops too.
- Nothing is sent to Google or any ad tool. The existing visit events are unchanged and do not
  carry the creative code. Sign-up and paid-plan events now also wait for consent.
- No chat text, profile answer, email, name, IP address or device detail is stored. The chat
  function passes a member id, a random key and one yes/no flag.
- The four tables are closed to the browser. Admins see totals through one database function
  that checks the admin role itself; no row per person is ever returned.
- Deleting an account removes its measurement rows automatically.
- A failed or slow measurement call cannot fail, delay or change a chat reply or the allowance.

## Files

- `docs/launch-measurement/launch_measurement.sql` — the database script, for review. Not in
  `supabase/migrations/` on purpose: that folder is written only when a migration is applied.
- `supabase/functions/_shared/growthMeasure.ts`, and five added lines in
  `supabase/functions/anthropic-chat/index.ts`.
- `src/lib/growth.ts`, `src/lib/growthSync.ts`, `src/lib/igEntry.ts`,
  `src/components/system/GrowthMeasurement.tsx`.
- `src/pages/AdminGrowth.tsx`, `src/hooks/useGrowthDashboard.ts`.
- Tests: `src/lib/growth.test.ts`, `src/lib/growthSync.test.ts`, `src/lib/igEntry.test.ts`,
  `src/lib/emailCode.test.ts`, `src/test/growthSql.test.ts` (runs the script in a throwaway
  in-memory database with made-up members).

Run them with `bunx vitest run --maxWorkers=2 --minWorkers=1`.

## Turning it on (from the main project, in this order)

1. Review `launch_measurement.sql` and apply it with the migration tool. Until then the app
   behaves exactly as before and `/admin/growth` says measurement is not switched on.
2. Accept the draft. That attempts to deploy the changed `anthropic-chat` function; if it does
   not update, deploy it from the main project.
3. Publish.
4. Put `utm_content=c01` (c02, c03) on the Instagram ad links.

Order matters only for tidiness: the app and the chat function both tolerate the database
script being absent.

## Not yet verified (needs the live project)

- The script against the real database (it was run on PostgreSQL in memory, not on Supabase).
- One real path end to end: open /ig with a creative code, allow analytics, sign up, send two
  messages, see the member counted on `/admin/growth`.
- That the chat function's background call finishes after the reply on Supabase's runtime.
- `/admin/growth` signed in as a real admin (checked here with a made-up admin and stubbed
  totals at 320, 390 and 1280 wide).
- Turning analytics off in a real account and seeing the row removed.
- Account deletion removing the rows on the real database (the link is the same one profiles
  already use).

## Known limits

- Only members who allow analytics are measured, so totals are lower bounds. The page shows
  how many new accounts were measured.
- A visit cannot be joined to a person, so there is no visit-to-sign-up rate; attribution is
  same-device only. Opening /ig in Instagram and signing up in another browser loses it.
- Members who joined before this goes live are not measured.
- "Paid" is "on an active paid plan now", so someone who upgraded and cancelled drops out.
  Monthly plan value is list price (19 / 29 / 39), not cash received.
- Returns use UTC days.
- Anyone can call the visit counter, so visit and tap numbers can be inflated by a script;
  sign-up and later numbers cannot.
- An exchange is counted once per reply Kai returns. The crisis handoff is never counted.
- Visit rows are not purged automatically; delete rows older than you need with
  `DELETE FROM public.growth_touches WHERE day < current_date - 180;`
- Found while auditing, left unchanged: the existing button-tap event does not list the
  "preview" placement in its registered schema, so preview taps may be dropped by the built-in
  visit analytics on the published site. heartlines' own count above does include them.
