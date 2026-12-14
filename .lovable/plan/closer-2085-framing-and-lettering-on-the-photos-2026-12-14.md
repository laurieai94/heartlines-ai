# Closer 2085 framing and lettering on the photos

## What will change
- Bring the original 2085 couple closer in scale to the other four couples using a portrait crop of the existing photograph. Keep both heads, hands and shoes visible, with breathing room.
- Place the year on the bottom-left corner of every photo, with “what it's all for” directly underneath it.
- Remove the separate burgundy caption strip. Keep the existing year gradient, white tagline and brand fonts.
- Keep the photos edge to edge. Leave the other four photographs and their poses unchanged.
- Keep the phone wordmark above the photos, never over faces.

## Build order
1. Make a reversible homepage-only 4:5 crop from the original 1920 × 1200 photograph. Inspect the crop before using it; preserve the original file and do not generate a replacement couple.
2. Replace only the 2085 homepage photo reference and align its critical preload. Let the cropped photo display full width at its natural height, like the other four.
3. Move each year/tagline pair inside the photo at bottom left, with a subtle lower-edge dark fade for readability. Keep lettering clear of people’s feet and hands.
4. Preserve the five-slide order, rotation timing and shared height reservation so the page below does not jump.
5. Check every slide at 320, 430, 770 and 1280 pixels wide: edge-to-edge photos, visible heads and shoes, readable lettering within the photo, no face overlap from the phone wordmark, no horizontal scrolling and stable rotation. Run existing tests and check for build errors.

## Technical details
- The current carousel uses natural-height images with a separate caption strip; the 2085 source is landscape while the other four are portrait.
- Adjust `HeroCarousel.tsx` for the new 2085 proportions and absolute on-photo caption placement.
- Keep the homepage-only crop separate from studio originals and update `criticalResources.ts` to the same image pointer.
- Update the architecture rule that currently specifies captions below the photos to reflect the approved on-photo placement.
- No sign-in, member data, chat, pricing or other homepage sections change.

## Delivery
Save and verify in preview only. Publishing remains a separate action.
