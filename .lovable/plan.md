# Varied couple poses in the homepage photos

## Direction
Make the five-photo sequence feel candid rather than repeating the same hand-holding portrait. Some couples should show connection without holding hands.

Keep the original 2085 couple unchanged. Preserve the same people, outfits, rooms, aged-forward campaign style and warm photographic treatment in the other photos.

## Photo changes
First inspect all current portrait and landscape sources together. Use this intended mix for the other four scenes, changing only images that need it:
- 2065: relaxed shoulder-to-shoulder closeness, one partner leaning in, hands resting separately.
- 2072: turned toward one another, sharing a quiet laugh, hands resting on their own laps or the bed.
- 2078: one arm around a partner’s shoulders, different seated angles, no clasped hands.
- 2091: comfortable everyday closeness, one partner resting against the other, hands separate and naturally placed.

Retain hand-holding in the unchanged 2085 scene. Avoid repeating the same arm-around or leaning pose across the edited scenes. No new people or forced romantic gestures.

## Preserve
- Full-body visibility, including shoes, with natural anatomy.
- Edge-to-edge images and the complete photo section visible in the first screen.
- Portrait photos on phones and matching wider-room versions on larger or landscape screens.
- The heartlines stamp clear of faces, year and tagline at bottom left, existing timing and layout.
- All original assets for reversibility; Instagram studio images remain untouched.

## Implementation
Inspect the existing images, then estimate the complete image-editing cost and obtain spending approval if required before generating. Edit each selected portrait once, then use that edited portrait as the reference for its matching landscape version so poses and identities agree.

### Technical details
Update only the relevant photo pointers in `src/components/landing/HeroCarousel.tsx` and any matching homepage preloads found during implementation. Save new media through Lovable Assets. Do not change carousel logic, styling, captions or timing.

## Verification
Review every edited portrait and landscape image for distinct poses, unclasped hands where requested, realistic fingers and limbs, preserved identities and full bodies. Check all five slides in the running homepage on phone, tablet and desktop for framing, first-screen fit and stamp/caption clearance. Run existing app tests and confirm a clean build check. Save in preview; do not publish automatically.
