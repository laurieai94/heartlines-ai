# src/lib rules

- Route `/ig` starters and attribution through `src/lib/igEntry.ts`: starters by id into the chat box, never a URL or auto-send; events consent-gated with campaign labels only.
- Emailed sign-in codes go only through `AuthContext` `sendEmailCode`/`verifyEmailCode`, `EmailCodeStep` and `src/lib/emailCode.ts`, so screens cannot drift.
- Launch measurement is first-party only: browser calls go through `growth.ts` behind `consent.ts` (`growthSync.ts` handles enrolment and revocation), admins read totals via `get_growth_dashboard`, and nothing goes to Google or ad tools. Rollout: `docs/launch-measurement/README.md`.
