# Move the relationship question into the optional section

Move “how do you two do this?” inside the existing “optional +better insights” section, rather than displaying it above that section.

## Changes

- Keep the question’s wording, answer choices and saved answers unchanged.
- Place it first inside the optional section for people in the talking stage, a relationship, or a situationship.
- Ensure people who select situationship can open the optional section too.
- Leave completion requirements and Kai’s use of the answer unchanged.

## Technical details

In `YourRelationship.tsx`, move `RelationshipStructureCard` inside `OptionalGroup`, retaining its `isSeeingSomeone` condition. Include that condition in the optional group’s visibility check. Update the outdated placement comment. No storage or coaching changes.

## Checks

- Confirm the question is hidden when the optional section is closed and visible when opened.
- Check talking stage, relationship and situationship selections, plus an unrelated status where the question should not appear.
- Confirm selecting an answer still works; run the existing optional-answer tests and check phone and desktop layouts.
