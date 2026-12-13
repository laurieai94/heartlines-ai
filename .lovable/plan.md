# Keep the heartlines wordmark off faces on phones

## Change

The screenshot shows the heartlines wordmark covering a person's face. The homepage currently places the logo in a fixed top-right overlay, independently of the carousel photos.

On phones, give the existing heartlines wordmark and its powered-by line a compact burgundy strip immediately above the carousel photo, below the navigation. Keep the wordmark outside the photo area so it cannot cover anyone's face on any of the five slides, even as phone dimensions change. It should scroll with the carousel rather than float over other content.

Leave desktop placement unchanged. Keep the five photos, their framing, the year and tagline, rotation timing, navigation controls and the rest of the homepage unchanged. Reuse the existing logo artwork and brand colours; no new branding or generated images.

## Implementation order

1. Make the existing fixed wordmark desktop-only and add its phone-only placement above the carousel.
2. Account for the navigation height and carousel's existing negative top margin so the new strip and photos do not overlap.
3. Check all five slides on narrow and wide phones, including scrolling, and confirm the logo rectangle stays outside the photo rectangle.
4. Check desktop at 1280 × 1800 to confirm its existing placement and carousel remain unchanged. Verify compilation and existing app tests.

## Technical details

Use the existing wordmark import in `src/components/landing/LandingPage.tsx` and the existing carousel in `src/components/landing/HeroCarousel.tsx`. Review `.heartlines-logo-fixed` in `src/styles/mobile-optimizations.css` when applying the phone-only change. Use the existing mobile breakpoint consistently. No data, sign-in or Kai changes.

## Completion

All five phone slides keep both people's faces unobstructed by the heartlines wordmark. Desktop appearance is unchanged. Changes stay in preview until published.
