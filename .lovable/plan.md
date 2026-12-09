# heartlines visual refresh + QA

## Direction

Modernize the existing experience without redesigning the product. Keep the lowercase voice, current copy, cinematic photography, film grain, coral/rose warmth, script headings, and Kai's existing intelligence and behavior.

The first implementation pass starts with the shared visual foundation and homepage. Public pages follow, then the signed-in visual shell as a separate pass.

## 1. Fix confirmed QA issues first

- Remove the oversized desktop gap caused by stacked carousel, spacer, and hero minimum heights while retaining intentional section spacing.
- Make signed-out `/account` behavior consistent with `/coach` and `/profile` by sending visitors to sign-in.
- Add specific lowercase browser titles/descriptions to sign-in, sign-up, and 404; correct the contact title.
- Fix visible punctuation inconsistencies, including the missing "by" in the showcase demo tagline and public-facing em/en dashes.
- Replace the carousel year's orange starting color with the established coral-to-rose treatment.
- Correct invalid image priority attributes and remove unused image preloads; stop eager-loading the entire carousel.
- Check plans and other public pages for excess trailing space without changing their content or plan logic.

## 2. Establish one shared visual foundation

- Bring the global burgundy background back to the approved deep burgundy, with cream text, warm gold accents, and coral/rose highlights.
- Consolidate hand-written colors, gradients, shadows, radii, and glow effects into semantic tokens and reusable variants.
- Keep the existing font character but assign clear roles: script for brand/signature headings, editorial serif for major statements, and one clean sans for interface/body copy.
- Preserve accessibility contrast and reduced-motion behavior. Do not introduce a light theme or alter dark-mode behavior as part of this pass.

## 3. Refresh the homepage part by part

### Hero and carousel
- Keep all ten photographs, future years, "what it's all for", wide framing, headroom, crossfades, and analog grain.
- Tune the grade, vignette, grain, type contrast, and image loading together so the photography feels richer without becoming heavier.
- Remove the excess vertical dead space and keep the headline, phone, navigation, and carousel fully visible at phone, tablet, laptop, and tall-desktop sizes.

### Homepage sections
- Preserve section order, copy, CTAs, the four-step flow, the six timeline items, and the closing/footer structure.
- Establish a consistent spacing rhythm and stronger hierarchy between photography, editorial copy, cards, and calls to action.
- Retain "meet kai", "how it works", and "why we're different" in the script face, but reduce competing glow, shimmer, gradients, and floating decoration so one focal point leads each section.
- Refine buttons and cards through shared variants instead of repeating custom inline treatments.

## 4. Carry the system through public pages

- Apply the same typography, color, button, spacing, and navigation rules to auth, plans, mission, contact, legal/privacy, 404, and showcase.
- Preserve the solid burgundy auth backgrounds, existing authentication behavior, current plan indicators, pricing rules, and showcase phone sizing.
- Keep the showcase as a showcase, with its two-column presentation and fully visible phone; only correct visual drift and the confirmed tagline issue.

## 5. Signed-in visual shell, separately

- Refresh only presentation and layout in chat, people/profile, and account after the public experience is approved.
- Do not change Kai prompts, models, memory, crisis handling, subscriptions, profile isolation, questionnaires, or data logic.
- Any signed-in functional QA requires a real test session; no claim of passing those workflows will be made without one.

## Verification

- Add focused regression tests for signed-out account routing and other changed behavior where the project supports them.
- Exercise every public route at 390px mobile, tablet, 1280px desktop, and a tall desktop viewport; check overflow, clipping, spacing, navigation, forms, console errors, and failed requests.
- Recheck the homepage carousel across multiple slides for headroom, grain, crop, and image-loading behavior.
- Run available tests, inspect the final build result, and verify the central public flows in the browser.
- Record explicitly that signed-in chat, onboarding, profile, account, and checkout remain unverified unless a test account is available.

## Technical notes

Primary files: `src/index.css`, `tailwind.config.ts`, `src/components/landing/LandingPage.tsx`, `HeroCarousel.tsx`, `HeroPhoneScroll.tsx`, shared brand/layout/UI components, public page files, and `index.html`.

This is a presentation and QA initiative, not a product rewrite. No new imagery, messaging platform, AI behavior, billing behavior, or database changes are included.
