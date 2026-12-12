# Post studio: lighter creme, and the four-row order confirmed

## What you get

- The cream posts switch from the deeper creme to the lighter one, the app's lightest peach.
- The four rows stay exactly as you listed them. I checked the saved posts and they are already in that order, so no post moves.

## 1. Lighter creme

- Applies to every post set to "Creme": "meet heartlines.", "unfortunately, being hot is not a communication style.", the third "things we text." thread and both "ask kai." posts. Any creme post added later gets it too.
- Lettering stays burgundy. Bubbles stay burgundy and coral-to-rose.
- The deeper creme is removed from the posts, not from the app.

One thing to know before you approve: the lighter creme is only a little warmer than the near-white you started with. On its own it can read as white; next to the burgundy and photo posts it reads as creme. I will check it at grid size and tell you plainly if it looks white again.

## 2. The order, as saved now

| Row | Left | Centre | Right |
|---|---|---|---|
| 1 | meet heartlines. less spiral, more send. | 2085, what it's all for. | your heartbreak isn't training data. |
| 2 | things we text: "can we have sex instead of talking about our feelings?" | most ai assumes you're straight. rude. | unfortunately, being hot is not a communication style. |
| 3 | things we text: "i'm not looking for anything serious." | horny is not a reason to reopen negotiations. | things we text: "i feel like you never listen to me." |
| 4 | ask kai: seven-paragraph text | ask kai: the sex is incredible but we fight every three days | in 2085, let's still be dancing in the kitchen. |

- The three posts in row 1 stay pinned.
- The 2085 card keeps its two-line signature with a full stop, without the long dash.

## What does not change

- Every post's words, captions, sign-offs, pins, status and dates.
- The burgundy, coral and photo posts.
- Who can open the studio.

## Still open, not part of this step

- Post 12's line is about a kitchen but its photo is the two women on the couch. A kitchen photo would need to be made for it.
- Posts 5, 10 and 11 have empty captions.

## Checks before I report back

- Download the five creme posts at full Instagram size and look at them at full size and at grid size.
- Confirm the flip phone and the coral-to-rose bubbles still stand out.
- Render the twelve-post grid in this order and save it and the changed posts to Files as new versions, keeping the earlier ones.

## Technical details

- `src/lib/socialPosts.ts`: change `BRAND.creme` from `hsl(25 92% 91%)` (`--peach-100`) to `hsl(25 100% 97%)` (`--peach-50` in `src/index.css`) and update its comment. No other code changes; `PostCanvas.tsx` already reads `BRAND.creme`.
- No database change: positions 1 to 12 in `public.social_posts` already match the requested order, and pinned posts are positions 1 to 3.
- Run `bunx vitest run --maxWorkers=2 --minWorkers=1`, read the build entry, then render through the running app with Playwright and the stubbed admin.
- Update the campaign memory note: lighter creme replaces the deeper one; the four-row order and each row's job.
