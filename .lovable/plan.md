# 2085 campaign design system: aligned with heartlines

## Goal
Update the existing campaign design system in Files so the first campaign feels like the heartlines web app, not a separate brand. Keep the signature message **2085 / what it’s all for.** and the three chosen pillars.

## Verified starting point
- The existing campaign document uses Shrikhand for the year and wordmark, and Inter for hooks and supporting text.
- The app loads Shrikhand, Inter, Playfair Display, Crimson Text and Glacial Indifference. Its homepage uses Shrikhand for years, Playfair Display for editorial headlines and Inter for the year’s supporting line. The wordmark’s supporting tagline uses Glacial Indifference.
- The homepage year treatment is a 135-degree gradient: `#FF8A50 → #FF7A70 → #FF6B9D`.
- Colour references differ: the current campaign document uses `#33000D`; the app’s body and background token use `hsl(350, 100%, 20%)`; its separate brand-guidelines page lists another background. Use current homepage styling as the source for campaign alignment, and label the differences rather than copying outdated colour labels.
- The campaign document includes the three latest ad previews and notes that some photos and text placements still need approval.

## Work
1. **Create a source-backed palette.** Pull colours from the app’s active styles and homepage treatment. Show exact values, swatches and roles for burgundy, cream, white over photography, warm gold and the coral-to-rose year gradient. Convert HSL values accurately instead of trusting hex comments. Keep true orange out of new standalone accents.
2. **Define typography by role.** Use Shrikhand for 2085 and brand display; the real heartlines logo for the sign-off; Playfair Display for editorial campaign headings; Inter for short on-image hooks, the signature line and readable supporting copy. Document Glacial Indifference for the existing brand tagline and Crimson Text as a secondary app font, not an extra ad font. Show real font specimens and specify weights, spacing and minimum sizes.
3. **Update the existing design system in place.** Keep its campaign idea, selected hooks and owner-approved photo direction. Restyle the document with the app palette and typefaces. Include the fixed signature with its final full stop, a clean layout diagram, logo clear-space rules and consistent placement of “your ai relationship coach” and “start free at heartlines.ai”.
4. **Provide repeatable campaign specifications.** Define square, portrait-feed and full-screen layouts, text-safe areas, readable footer sizes, photograph framing and distinct room colours. Separate current ad previews from proposed templates so alignment does not imply that unfinished images were approved.
5. **Check and save.** Check font loading, colour accuracy, mobile readability, overflow and text over faces or shoes. Save the revised system at its existing Files location and keep it in the existing 2085 campaign collection. Update campaign notes to make the app the source of truth for future typography and colours.

## Scope boundaries
- No changes to the web app’s appearance or functionality.
- No new couple photos or replacement ad exports in this step; the system guides those future revisions.
- Do not change the chosen hooks or turn unverified privacy claims into verified facts.
- No Facebook or Instagram connection, campaign creation, launch or spending.

## Deliverable
One updated, visual **2085 / what it’s all for. campaign design system** in Files, with verified app-derived colours, typography samples, reusable layout specifications and clearly labelled current previews.

## Technical details
Source references: `src/index.css`, `tailwind.config.ts`, `index.html`, `src/components/landing/LandingPage.tsx`, `src/components/landing/HeroCarousel.tsx`, and the brand wordmark. Update `ads/2085_campaign_design_system.html` in Files rather than creating a competing second system. Back up the existing document immediately before replacement and verify the saved result visually.
