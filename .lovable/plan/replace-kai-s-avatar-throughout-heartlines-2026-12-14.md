# Replace Kai’s avatar throughout heartlines

## Image and appearance
- Use the portrait from your uploaded screenshot: curly auburn hair, freckles and a dark turtleneck.
- Crop out the surrounding burgundy area, bottom text and screenshot controls. Preserve the portrait’s cream background and fine gold circular edge.
- Keep Kai’s existing circular presentation, sizes and placement. Adjust image framing only where needed to prevent clipping the face or adding a second visible border.
- This uses the screenshot’s available resolution; small chat avatars should suit it better than large displays. Do not generate a different face or invent extra image detail.

## Scope
- Update the shared Kai image used in chat headers, messages, the thinking indicator, coaching buttons, homepage portraits and phone demos, showcase pages and the brand guide.
- Replace the separate hard-coded image in the screen-recording demo with the shared Kai image.
- Align the initial image preload with the replacement so the old portrait does not load unnecessarily.
- Preserve the old image for a reversible change. Leave member avatars, Kai’s replies, profile data, navigation and homepage photos unchanged.

## Build order
1. Make and inspect a clean, square crop from the screenshot.
2. Store the cropped portrait as a new hosted image and save its asset pointer in the project.
3. Update Kai’s shared portrait, the separate demo reference and image preload.
4. Check small and large circular portraits on phone and desktop, including the homepage and accessible demos. Check signed-in chat if an authenticated session is available; explicitly report any chat screen that cannot be checked.
5. Run the existing checks, search for remaining live references to the old Kai portrait, and save the change.

## Technical details
- The shared source is `BRAND.coach.avatarSrc` in `src/branding.ts`.
- `src/components/showcase/KaiScreenRecording.tsx` currently has its own old-image constant; make it use `BRAND.coach.avatarSrc`.
- `index.html` currently preloads the old image; update it to the new hosted URL. The critical-image lists already read the shared source.
- Keep the new image as a Lovable Assets pointer rather than a binary in the repository.

## Delivery
The replacement will be saved in preview for review. Publishing to heartlines.ai is a separate action.
