import { describe, expect, it } from "vitest";
import type { ProfileData } from "../types";
import { areRequiredFieldsComplete, getCompletedRequiredFieldsCount, getTotalRequiredFieldsCount } from "./requirements";
import { calculateProgress, getTotalApplicableFieldsCount } from "./validation";

const base = {
  name: "sam", age: "50-64", gender: ["Man"], orientation: ["Gay"], pronouns: "he/him",
  relationshipStatus: "married", relationshipLength: "10+ years",
  relationshipChallenges: ["money stress and financial decisions"], relationshipWorking: ["solid friendship foundation"],
  stressResponse: ["x"], conflictStyle: ["x"], loveLanguage: ["x"],
  heartbreakBetrayal: ["x"], familyStructure: ["x"], attachmentStyle: "x",
} as unknown as ProfileData;

describe("relationship structure is optional", () => {
  it("answering it or leaving it blank changes neither progress nor required answers", () => {
    const withAnswer = { ...base, relationshipStructure: "open" } as ProfileData;
    expect(calculateProgress(withAnswer)).toBe(calculateProgress(base));
    expect(getTotalApplicableFieldsCount(withAnswer)).toBe(getTotalApplicableFieldsCount(base));
    expect(getCompletedRequiredFieldsCount(withAnswer)).toBe(getCompletedRequiredFieldsCount(base));
    expect(getCompletedRequiredFieldsCount(base)).toBe(getTotalRequiredFieldsCount());
    for (const section of [1, 2, 3, 4]) expect(areRequiredFieldsComplete(section, base)).toBe(true);
  });
});
