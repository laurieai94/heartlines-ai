# Post studio: creme backgrounds and the bedroom photo as post 5

## What you get

- The cream posts stop reading as white. Their background becomes the deeper creme you picked, which is already one of the app's colours.
- Post 5 becomes the lived-in bedroom photo with "most ai assumes you're straight. rude."
- Nothing is deleted. The kitchen line and its caption move to a new draft at the end of the list.

## 1. Creme background

- Applies to every post set to "Cream": today that is "meet heartlines.", "unfortunately, being hot is not a communication style.", the third "things we text." thread and both "ask kai." posts. Any cream post you add later gets it too.
- Lettering on those posts stays burgundy. Bubbles stay burgundy and coral-to-rose.
- The pale cream used for lettering on burgundy posts and photos does not change.
- The background option in the editor is renamed from "Cream" to "Creme".

## 2. Post 5

| | Now | After |
|---|---|---|
| Photo | Two women on the couch | Lived-in bedroom |
| Words on the image | in 2085, let's still be dancing in the kitchen. | most ai assumes you're straight. rude. |
| Caption | that's the whole point. better words. fewer regrets. stronger relationships. | Empty, for you to write |
| Sign-off | 2085 — what it's all for. | 2085. what it's all for. |
| Status | Draft | Draft |

- The kitchen line, its caption and the two-women couch photo are kept together as a new draft, post 12, so you can bring it back when there is a kitchen photo for it.
- The sign-off loses its long dash on the new post 5, matching the campaign signature. The kept kitchen draft keeps its sign-off exactly as you wrote it.
- The caption is left empty because the kitchen caption does not fit the new line. I can suggest one when we reach this post.

## What does not change

- All other posts, captions, pins, order and dates.
- The photo template, margins, fonts and wordmark.
- The paid-ad images in Files.
- Who can open the studio.

## Checks before I report back

- Download each cream post and post 5 at full Instagram size and look at them at full size and at grid size.
- Confirm the flip phone and the coral-to-rose bubbles still stand out on the creme.
- Confirm the burgundy, coral and photo posts look the same as before.
- Render the updated grid sheet and save it and the changed posts to Files as new versions, without overwriting the earlier ones.

## Things to know

- I have only checked the studio with a stand-in admin, so please confirm it looks right in your signed-in studio.
- Post 5 and post 12 are saved posts, so this step changes two saved records: one edited, one added. Both stay drafts.

## Technical details

- `src/lib/socialPosts.ts`: add `creme: "hsl(25 92% 91%)"` to `BRAND` (the app's `--peach-100` from `src/index.css`); relabel the `cream` background option "Creme". The stored value stays `cream`, so no schema or trigger change.
- `src/components/studio/PostCanvas.tsx`: `surface("cream")` uses `BRAND.creme` for the background; `BRAND.cream` stays for lettering and for left bubbles on burgundy and coral posts.
- Data change on `public.social_posts` (no migration): update position 5 to `photo_key = 'bedroom'`, the new headline, empty caption and the new sign-off; insert position 12 as a draft `photo` post carrying the old headline, caption, sign-off and `two_women_couch`.
- Run `bunx vitest run --maxWorkers=2 --minWorkers=1`, read the build entry, then render through the running app with Playwright and the stubbed admin.
- Update the campaign memory note with the post 5 change.
