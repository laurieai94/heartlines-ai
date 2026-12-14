import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import YourRelationship from "./YourRelationship";
import type { ProfileData } from "../../types";

vi.mock("../../hooks/useAutoScroll", () => ({
  useAutoScroll: () => ({ scrollToNextRequiredQuestion: vi.fn(), scrollToElement: vi.fn() }),
}));
afterEach(cleanup);

describe("relationship structure in the optional section", () => {
  it.each(["Talking stage", "In a relationship (official)", "Situationship"])(
    "keeps the question inside the optional section for %s",
    (relationshipStatus) => {
      const updateField = vi.fn();
      render(<YourRelationship profileData={{ relationshipStatus } as ProfileData} updateField={updateField} handleMultiSelect={vi.fn()} isActive />);
      expect(screen.queryByText("how do you two do this?")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Optional section" }));
      expect(screen.getByText("how do you two do this?")).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: /^open$/ }));
      expect(updateField).toHaveBeenCalledWith("relationshipStructure", "open");
      fireEvent.click(screen.getByRole("button", { name: "Optional section" }));
      expect(screen.queryByText("how do you two do this?")).not.toBeInTheDocument();
    },
  );

  it("does not show the question for a single member", () => {
    render(<YourRelationship profileData={{ relationshipStatus: "On the apps" } as ProfileData} updateField={vi.fn()} handleMultiSelect={vi.fn()} isActive />);
    fireEvent.click(screen.getByRole("button", { name: "Optional section" }));
    expect(screen.queryByText("how do you two do this?")).not.toBeInTheDocument();
  });
});