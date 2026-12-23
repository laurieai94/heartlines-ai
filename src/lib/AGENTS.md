# src/lib rules

- Route `/ig` starters and attribution through `src/lib/igEntry.ts`: starters by id into the chat box, never a URL or auto-send; events consent-gated with campaign labels only.
- Emailed sign-in codes go only through `AuthContext` `sendEmailCode`/`verifyEmailCode`, `EmailCodeStep` and `src/lib/emailCode.ts`, so screens cannot drift.
