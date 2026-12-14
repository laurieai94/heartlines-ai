# Edge-to-edge photos with natural height

## Result

Make each homepage photo span the full width with no burgundy side borders. Let its height follow the photograph’s proportions, keeping both people completely visible without stretching or cropping.

You chose natural height rather than generating wider rooms. Portrait photos will therefore make this section taller on desktop. No new images or image-generation spending are needed.

## Changes

1. Replace the current fixed screen-height photo box with full-width images at their natural proportions.
2. Preserve the four revised photographs, their new poses, and the unchanged original 2085 photograph.
3. Keep the year and “what it's all for” immediately below the photograph in a compact burgundy caption area, so neither covers bodies or shoes.
4. Keep the phone wordmark above the photographs and retain desktop wordmark styling. Start photos below navigation so heads are not hidden behind it.
5. Preserve the five-slide order, four-second rotation, crossfade, photo grading and grain.

## Different photo shapes

The original 2085 photograph has a different shape from the portrait photos. Reserve enough height for the tallest slide so the content below does not jump during rotation. Every active photograph still reaches both horizontal edges at its natural height, with its caption immediately beneath it. Any remaining reserved space sits below that caption, never beside or within the photograph.

## Verification

Check all five slides at 320px, 430px, your 770px preview width, and 1280px desktop width:

- Photos touch both horizontal edges, with no side borders.
- Full photographs remain visible, including heads and shoes.
- Navigation, phone branding and captions do not obscure people.
- Rotation loops and the following homepage content does not jump.
- No horizontal scrolling is introduced.

Run existing regression tests and confirm the latest build check. Save in preview; publishing remains separate.

## Technical details

Scope presentation changes to `src/components/landing/HeroCarousel.tsx`, with a homepage placement adjustment only if needed. Use full-width, auto-height images and reserve the carousel height from the image proportions; retain layered crossfades without a fixed viewport-height crop. Update the architecture rule to reflect natural-height full-width photos rather than inset image fitting. Keep existing photo pointers and critical preloads unchanged.

No changes to Instagram studio assets, coaching, profiles, billing or other homepage sections.
