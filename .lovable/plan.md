# heartlines post studio: the nine posts, one by one

## What you get

A private page in the app, open only to you, where the nine Instagram posts from your list live as real, editable posts. Each post has its picture, caption, sign-off line and a date. You download the finished image, copy the caption and post it on Instagram yourself. Automatic posting is a later step and is not built now.

Nothing in the member-facing app changes: no navigation, brand kit, chat, billing or sign-in changes. Existing campaign images and guides in Files stay as they are.

## The nine posts as supplied

All wording below is yours, loaded word for word as drafts. The "look" column is my recommendation so the grid mixes people, cream, coral-to-rose and only a little burgundy, as you asked. Each one is confirmed with you individually before it is marked approved.

| # | Words on the post | Type | Recommended look |
|---|---|---|---|
| 1 | horny is not a reason to reopen negotiations. | bold text card | burgundy, cream lettering |
| 2 | meet heartlines. / less spiral, more send. | intro with flip phone | cream |
| 3 | your heartbreak isn't training data. / private by design. | photo or text card | privacy couch photo, large hook |
| 4 | things we text: "can we have sex instead of talking about our feelings?" / "we tried that." / "fair." | text thread | coral-to-rose background |
| 5 | in 2085, let's still be dancing in the kitchen. | photo or text card | two-women couch photo for now |
| 6 | unfortunately, being hot is not a communication style. | bold text card | cream, burgundy lettering |
| 7 | things we text: "i'm not looking for anything serious." / "you literally have a toothbrush here." | text thread | burgundy |
| 8 | 2085 / what it's all for. | title card | burgundy, centred year |
| 9 | things we text: "i feel like you never listen to me." / "that's not true." / "incredible demonstration." | text thread | cream |

Pins, as you listed: post 2 (what it is), post 3 (why trust it), post 8 (why it matters).

Captions and sign-off lines from your list are loaded with each post and stay editable.

## Things I will raise with you as we reach each post

- Posts 1 and 4: the sexual humour is fine for unpaid posts, but these two should not be run as paid ads; Instagram restricts that in advertising. They will be marked "unpaid only".
- Post 3: "your heartbreak isn't training data." is already confirmed by you. "private by design." is a new claim, and your own note says to use it only if it exactly matches the product. It stays off the image until you confirm it.
- Post 5: there is no kitchen photo yet. Options when we get there: use an existing couple photo, make a new kitchen photo in the campaign look, or run it as a text card.
- Post 8: a burgundy title card, or the strongest couple photo with the year large. The centred card is still only a working pick.
- Sign-offs: two of your lines use a long dash ("heartlines — messy, modern love." and "2085 — what it's all for."). Your brand rules avoid that dash and the campaign signature is "2085" over "what it's all for." I recommend "heartlines. messy, modern love." and the two-line signature, and will ask before changing any wording.
- Bubbles: your list says gray and pink. The approved style is cream and coral-to-rose drawn bubbles, so I will use those unless you say otherwise.
- Photos: three of nine posts show people in this list, fewer than the last grid. Posts 3, 5 and 8 are the places to add more.

## How we work through it

1. Build the studio page with all nine loaded as drafts in your order.
2. Review post 1 together: look, wording, caption, sign-off. You approve or change it in the page, or tell me and I change it.
3. Repeat for posts 2 to 9, one at a time. Any new photo is made only when its post comes up and you ask for it.
4. Once posts are approved, you give each a date in the planner and see the nine as they will sit on the profile, with the three pins on top.
5. On the day, download the image, copy the caption, post it, and mark it posted.

## What the page does

- Shows the nine posts as a three-across grid that matches the Instagram profile, plus a list ordered by date.
- Opens one post at a time to edit: words on the image, background (burgundy, cream or coral-to-rose only), photo choice, text-thread messages, caption, sign-off, pin, date and status (draft, approved, scheduled, posted).
- Draws every post live from the existing brand kit: the app's burgundy, cream, warm gold and coral-to-rose, Shrikhand and Inter, the flip phone icon and wordmark. No new colours or typefaces.
- Text threads use the approved drawn bubbles, labelled "things we text.", never the app's real chat look.
- Photo posts keep the film grain and the large hook at the bottom.
- Downloads the post as a tall Instagram image and copies the caption with one button each.
- Lets you add a tenth or later post from the same five types, so the templates and lines are reusable.

## What is added to the backend, for your approval

- One new saved list of posts, readable and editable only by an admin account. No member can see it, and no member data is touched.
- No sign-in changes, no changes to existing tables, no file storage yet. The four existing couple photos are served as app images.
- Not included now: automatic posting to Instagram, uploading your own photos into the page, paid ads. Each is a separate later step.

## Technical details

- Route: a new admin-only page (for example `/studio`) alongside the existing `/admin` page, using the same admin check (`useUserRole` and the `has_role` database function). Linked from the admin page only; no other navigation changes.
- Table `public.social_posts`: position, post_type (text_card, intro, thread, title_card, photo), headline, subhead, thread_messages (jsonb), background (burgundy, cream, coral), photo_key, caption, cta, unpaid_only, pinned, status, scheduled_for, posted_at, created_at, updated_at. Grants to `authenticated` and `service_role` only; row-level security on; every policy requires `has_role(auth.uid(), 'admin')`. Validation by trigger, not check constraints. Seeded with the nine posts as drafts.
- Rendering: one React template per post type at a fixed 1080x1350 canvas, scaled down for preview; image download rendered in the browser, following the in-app download guidance.
- Photos: the four existing clean couple portraits added as CDN assets with grain applied; lettering is drawn by the template, so type, margins and logo placement are identical on every post.
- Tests: a small test for the rules that matter (a post cannot be scheduled before it is approved; only three posts can be pinned), plus a check in the running app that the page loads for an admin, is refused for a non-admin, and that the home page, chat and admin page still work.
- AGENTS.md gets one rule recording that social post templates draw only from the brand tokens.

## Optional ideas, not in this build

- Automatic posting to Instagram once the manual planner is proven (needs the Instagram business account connected and Meta's approval).
- Uploading your own photos into the studio (needs file storage).
- A saved copy library of all your owner lines, searchable by pillar, feeding new posts.
