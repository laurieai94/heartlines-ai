# Mission page: editorial manifesto

## Direction
Reimagine `/mission` as a flowing statement of belief: oversized cream headlines, generous burgundy space, a clear story, and restrained rose accents. Keep the established lowercase heartlines voice, fonts, brand assets, and shared navigation.

The current page presents three glowing cards with much of their text behind “read more.” Replace that repeated treatment with an open, readable editorial layout.

## Page experience

1. **A strong opening**
   - Keep “our why” as a small introductory label.
   - Elevate the existing line “to build ai that protects what's real.” into the main headline, arranged over a few deliberate lines.
   - Pair it with a short introduction drawn from the existing mission text. Keep the laurie ai attribution quiet rather than competing with the headline.

2. **Our moment**
   - Present the AI-and-human-connection story openly, without a card or expansion button.
   - Use a small rose section label, a prominent opening statement, and a comfortable reading column.
   - Give “because progress means nothing if it forgets the people it was meant to serve.” its own typographic pause.

3. **What heartlines is**
   - Keep the “messy, modern love” positioning and concrete moments from the existing copy.
   - Organize the explanation into concise paragraphs about slowing down, finding words, and communicating without losing yourself.
   - Preserve the distinction that Kai is relationship coaching, not therapy.
   - Use an open two-column composition on wide screens and a single column on phones, not another set of boxes.

4. **From relationships to community**
   - Retain the laurie ai belief, Seattle context, and aspirational partnership story.
   - Clearly retain future-tense intentions; do not imply partnerships already exist.
   - Make “stronger relationships build stronger communities.” the second memorable statement.

5. **A quiet closing invitation**
   - Finish with one spacious invitation and the existing “get started” and “partner with us” actions.
   - Keep their destinations unchanged: `/signup` and `/contact`.
   - Preserve the existing footer.

## Visual rules
- Cream type on deep burgundy, with restrained rose accents and fine dividers.
- Use the existing brand fonts; no new typeface or imagery.
- Remove repeated glass boxes, decorative icon headings, orange gradients, heavy text shadows, and card-lifting effects from this page.
- Keep the page distinctive through scale, alignment, and rhythm rather than more decoration.
- Use short paragraphs and a narrow reading measure. Condense repetition without deleting the mission's core ideas.
- Minimal entrance motion only; content remains visible with reduced motion enabled.
- Avoid adding or strengthening privacy, encryption, or commercial claims as part of this visual redesign.

## Technical scope
- Rework `src/pages/Mission.tsx` and add narrowly scoped mission styling to `src/index.css` only where needed.
- Use semantic design tokens; add a token only if the existing palette cannot express the approved treatment.
- Reuse the current header, footer, button styles, authentication context, and page metadata.
- Remove unused imports after replacing the collapsible sections.
- No changes to sign-in, member profiles, Kai's behavior, stored data, integrations, homepage, or other pages.
- Record the page-scoped styling decision in `AGENTS.md` during implementation.

## Build order and checks
1. Restructure the existing story and establish the typographic hierarchy.
2. Apply the editorial spacing, palette, and mobile layout.
3. Check the running page at 390px, the owner's 868 × 732 view, and 1280 × 1800; also check a narrow 320px phone.
4. Verify headings and full story are readable without expansion, no horizontal overflow, the shared navigation and footer remain intact, and both closing actions reach the same destinations.
5. Check reduced-motion behavior, the latest build results, and existing front-end tests.

## Delivery
Save the redesign in preview for review. Publishing is separate; this plan does not publish the app.
