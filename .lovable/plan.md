# Wider homepage photos with natural couple poses

## What will change

Show both people head to toe, with space above their heads and below their shoes. Make each pair read as a couple, not two people placed next to each other.

The current carousel fills the screen with each image using a crop. Your screenshots show that this cuts off heads at wider screen shapes. Fix both the photo composition and how it fits the screen, rather than simply moving that crop.

## Photo direction

- Keep the original 2085 living-room couple photo unchanged; adjust only its on-screen framing.
- Edit the three other couch photos using their clean original images as references. Preserve the people, clothing, rooms and aged-forward Instagram style.
- Give each couch pair a different relaxed pose: one leaning into an arm around their shoulders, one turned toward each other with joined hands, and one with a partner reclining against the other. Keep affection understated, believable and clearly mutual.
- Widen the bedroom scene while retaining its everyday music-and-reading story. Keep both full bodies visible and make their connection clearer through proximity or a shared glance.
- Keep the lived-in interiors, cultural details and subtle film grain. No new lettering within the photographs.

## Screen framing

Fit the complete people within the photo area on phones, tablets and desktop. Allow the existing burgundy background to show where screen proportions require it rather than cutting off bodies or stretching images.

Keep the phone wordmark above the photographs, retain desktop branding, and preserve the five years, tagline, rotation and transitions. Keep text clear of faces and avoid obscuring feet with the year lockup.

## Build order

1. Inspect the clean source photos and confirm the image-editing cost before generation; ask for spending approval if required.
2. Make four revised photos and inspect each for full bodies, natural hands, clear couple connection and distinct poses.
3. Save new homepage-only image pointers, preserving the originals and leaving the Instagram studio photos untouched.
4. Update the carousel and its critical-image preloads together. Adjust image fitting to preserve the full-body composition.
5. Check every slide on narrow and wide phones, at your current 770px preview width, and on desktop. Verify faces, heads, shoes, branding and rotation.
6. Run regression checks and save the changes in preview. Publishing remains separate.

## Technical details

Use the Lovable CLI for image edits with the clean source photos, not the screenshots containing overlays. Store the revised images as new Lovable Assets pointers. Scope presentation changes to `HeroCarousel.tsx` and update `src/config/criticalResources.ts` to match the new photo set.

Do not overwrite existing photo assets or change coaching, profiles, billing or other homepage sections.
