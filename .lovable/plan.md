# Post studio: the reorganized 12-post order

## What you get

The twelve posts in the studio move into the order you listed. Three posts change places; the other nine stay where they are.

## The new grid

| Row | Left | Centre | Right |
|---|---|---|---|
| 1 | 1 · meet heartlines. less spiral, more send. | 2 · 2085, what it's all for. | 3 · your heartbreak isn't training data. |
| 2 | 4 · things we text: "can we have sex instead of talking about our feelings?" | 5 · most ai assumes you're straight. rude. | 6 · unfortunately, being hot is not a communication style. |
| 3 | 7 · ask kai: seven-paragraph text | 8 · horny is not a reason to reopen negotiations. | 9 · things we text: "i'm not looking for anything serious." / "you literally have a toothbrush here." |
| 4 | 10 · things we text: "i feel like you never listen to me." / "that's not true." / "incredible demonstration." | 11 · ask kai: "the sex is incredible but we fight every three days." | 12 · in 2085, let's still be dancing in the kitchen. |

## What moves

| Post | From | To |
|---|---|---|
| ask kai: seven-paragraph text | 10 | 7 |
| things we text: toothbrush | 7 | 9 |
| things we text: never listen | 9 | 10 |

## What does not change

- Every post's words, picture, colour, caption, sign-off, status and date.
- The three pinned posts in row 1.
- The 2085 card's two-line signature with a full stop, without the long dash.
- The lighter creme.

## What I see in this order, for you to decide later

- Row 3 puts two burgundy posts side by side ("horny is not a reason..." and the toothbrush thread).
- Row 4 puts two creme posts side by side (the never-listen thread and the second ask kai).
- If that looks heavy once you see it, one post's background can be switched in the studio; I am not changing any colours in this step.

## Still open, not part of this step

- Post 12's kitchen line sits on the two-women couch photo.
- The bedroom post and both ask kai posts have empty captions.

## Checks before I report back

- Read the saved posts back and confirm all twelve positions match the table.
- Render the twelve-post grid from the studio in the new order and look at it at grid size.
- Save the new grid sheet to Files as a new version, keeping the earlier ones.

## Technical details

- Data change only on `public.social_posts`, matched by content so the right rows move: the `ask kai.` thread whose first message starts "i wrote a seven-paragraph" → position 7; the thread starting "i'm not looking for anything serious." → 9; the thread starting "i feel like you never listen" → 10. One statement, no migration, no code change.
- The individual post images do not change, so only the grid sheet is re-rendered (Playwright with the stubbed admin).
- Update the campaign memory note's grid order.
