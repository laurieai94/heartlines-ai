import { describe, expect, it } from "vitest";
import { isKaiThread, pinError, profileOrder, statusChangeError } from "./socialPosts";

describe("post studio rules", () => {
  it("does not let a draft be scheduled or posted before it is approved", () => {
    expect(statusChangeError("draft", "scheduled", "2026-12-20T15:00:00Z")).toMatch(/approve/i);
    expect(statusChangeError("draft", "posted", null)).toMatch(/approve/i);
    expect(statusChangeError("draft", "approved", null)).toBeNull();
  });

  it("needs a date to schedule an approved post", () => {
    expect(statusChangeError("approved", "scheduled", null)).toMatch(/date/i);
    expect(statusChangeError("approved", "scheduled", "2026-12-20T15:00:00Z")).toBeNull();
    expect(statusChangeError("approved", "posted", null)).toBeNull();
  });

  it("allows only three pinned posts", () => {
    const posts = [
      { id: "a", pinned: true },
      { id: "b", pinned: true },
      { id: "c", pinned: true },
      { id: "d", pinned: false },
    ];
    expect(pinError(posts, "d")).toMatch(/three/i);
    expect(pinError(posts, "a")).toBeNull();
    expect(pinError(posts.slice(1), "d")).toBeNull();
  });

  it("shows pinned posts first, then the saved order", () => {
    const order = profileOrder([
      { position: 1, pinned: false },
      { position: 2, pinned: true },
      { position: 3, pinned: true },
      { position: 4, pinned: false },
    ]).map((p) => p.position);
    expect(order).toEqual([2, 3, 1, 4]);
  });

  it("treats a thread labelled for kai as an ask-kai post, and nothing else", () => {
    expect(isKaiThread({ post_type: "thread", headline: "ask kai." })).toBe(true);
    expect(isKaiThread({ post_type: "thread", headline: "things we text." })).toBe(false);
    expect(isKaiThread({ post_type: "text_card", headline: "ask kai." })).toBe(false);
  });
});
