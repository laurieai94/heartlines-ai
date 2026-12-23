# Bring "why we're different" in line with the rest of the homepage

## What you'll see

The six cards, their wording, their layout and the small illustrations inside them stay exactly as they are. Three things change so the section reads as part of the same page:

1. **Title** — "why we're different" gets the same soft pink shimmer as "meet kai" and "how it works", instead of plain cream.
2. **Accents** — the small numbered labels, line icons, tag outlines, the big "2:14 am" style timestamp and the card highlight on hover switch from warm gold to the coral and pink used everywhere else on the homepage. The "private, always" card keeps its gentle tint, in coral rather than gold.
3. **Button** — "find clarity, not chaos" becomes the same glowing coral-to-pink pill as "get started", and still opens the profile.

The line under the title ("for the moments that actually test you.") stays.

## What stays untouched

- Every other homepage section, the header, footer and carousel.
- Card order, copy, sizes and phone layout.
- The reading-focus scroll effect and reduced-motion behaviour.
- Warm gold elsewhere in the app (it is only removed from this one section).

## Steps

1. Restyle the section title to use the shared shimmer heading treatment.
2. Swap the gold accent for coral/pink within this section only.
3. Replace the outlined button with the homepage's glowing coral pill, keeping its link and label.
4. Remove the empty label slot above the title, which currently adds a small gap and shows nothing.
5. Check the section next to "how it works" on phone, your current window size and desktop: title, card colours, hover and button match; no sideways scroll; text contrast still readable; reduced-motion still calm.
6. Update the saved design notes, since the 20 December direction (gold labels, plain cream title, outlined button) is being replaced for this section.

## Technical details

- `src/components/landing/LandingPage.tsx`: give `#difference-title` the same classes and inline `textShadow`/`backgroundSize` as the "how it works" `h2` (`font-brand`, `bg-gradient-to-r from-pink-100 via-orange-200 to-pink-100 bg-clip-text text-transparent tracking-wider animate-text-shimmer`); delete the empty `.difference-eyebrow` span; replace the `.difference-cta` link with the "get started" glow markup wrapping a `Link to="/profile"`.
- `src/index.css` (`.difference-*` block, ~lines 1894–1933): introduce a section-scoped accent (`.difference-section { --difference-accent: var(--coral-300); }`) and point the existing `hsl(var(--accent) …)` uses at it (labels, `svg *` stroke, `.difference-card:hover`, `.difference-card-2`, `.difference-note`, `.difference-time > span`, focus outline); drop the heading size/letter-spacing overrides that fight the shared heading sizes; remove the now-unused `.difference-cta` and `.difference-eyebrow` rules. The global `--accent` token is not changed.
- `src/components/ui/timeline.tsx`: no structural change expected.
- Memory: update `design/landing-page-ui-components.md` and the shimmer line in `design/landing-page-motion-strategy.md`.
- No logic, data or dependency changes; verification is a Playwright pass at 390×844, 802×788 and 1280×1800 plus the existing test suite.
