# Profile contrast refinement

## Direction
Keep the existing heartlines personality and use the selected **cream text, pink glow** direction on `/profile` only. Preserve the homepage and all other screens.

## Changes
1. Keep the exact headline, existing brand typeface, size, alignment and line breaks. Replace its peach-to-pink text fill with warm cream and a tighter pink halo, giving the letters crisp edges without removing the nostalgic glow.
2. Give the profile screen's “unlock coaching with kai” pill a deeper burgundy surface and a clearer cream border. Keep its wording, shape, speech-bubble icon and real Kai portrait.
3. Give Kai's portrait a fine warm-gold ring, keeping its circular crop and restrained surrounding glow.
4. Preserve profile cards, spacing, questionnaire behaviour, completion requirements and the button's existing destination. No new features, imagery or dependencies.

## Technical details
- The headline is in `src/components/profile/ProfileBuilder.tsx`; it currently uses gradient text and three broad text shadows.
- The coaching pill is the shared `src/components/landing/UnlockCoachingButton.tsx`. Apply the contrast treatment through a profile-scoped class or opt-in appearance so other uses retain their current styling.
- Reuse existing cream, burgundy, pink and warm-gold semantic brand tokens. Keep any new appearance rules scoped to this profile header and pill rather than changing global typography or button defaults.

## Verification
- Check `/profile` at 320px, 390px, the current 686 × 731 viewport, and desktop, including the state where coaching is available.
- Confirm readable cream text, a subtle pink halo, a distinct button edge, visible keyboard focus and no overflow or avatar clipping.
- Confirm the coaching button still opens the existing chat and remains gated by the same profile-completion rule.
- Check the homepage and other shared-button uses remain unchanged, and review the latest build results.

## Delivery
Report the visual changes and checks, with any untested signed-in states clearly identified. Do not publish.
