import { describe, expect, it } from "vitest";
import { isKaiThread, isProductShot, productInitial, productScale, productTimestamp, duplicateProductPost, pinError, profileOrder, statusChangeError, type SocialPost } from "./socialPosts";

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

  it("changes only product demonstration threads, never other campaign templates", () => {
    expect(isProductShot({ post_type: "thread", headline: "ask kai." })).toBe(true);
    expect(isProductShot({ post_type: "thread", headline: "inside heartlines." })).toBe(true);
    expect(isProductShot({ post_type: "thread", headline: "things we text." })).toBe(false);
    expect(isProductShot({ post_type: "photo", headline: "ask kai." })).toBe(false);
  });

  it("uses fictional initials and deterministic editable wall-clock timestamps", () => {
    expect(productInitial([{ side: "right", text: "hi", userInitial: "s" }])).toBe("S");
    expect(productInitial([])).toBe("J");
    expect(productTimestamp({ side: "left", text: "hi", timestamp: "23:15" })).toBe("2026-01-01T23:15:00");
    expect(productTimestamp({ side: "left", text: "hi", timestamp: "99:99" })).toBe("2026-01-01T09:41:00");
  });

  it("duplicates without changing the original or inheriting its pin or publication state", () => {
    const original = { id: "original", pinned: true, status: "posted", scheduled_for: "date", posted_at: "date", caption: "caption", thread_messages: [{ side: "right", text: "fictional", userInitial: "J", timestamp: "10:00" }] } as SocialPost;
    const copy = duplicateProductPost(original, 13);
    expect(copy).toMatchObject({ position: 13, pinned: false, status: "draft", scheduled_for: null, posted_at: null, caption: "caption" });
    expect(copy).not.toHaveProperty("id");
    copy.thread_messages![0].text = "changed";
    expect(original.thread_messages[0].text).toBe("fictional");
    expect(original.pinned).toBe(true);
  });

  it("shows one or two messages at full size and longer exchanges at one shared smaller size", () => {
    const m = (n: number) => Array.from({ length: n }, () => ({ side: "left" as const, text: "hi" }));
    expect(productScale(m(1))).toBe(3);
    expect(productScale(m(2))).toBe(3);
    expect(productScale(m(3))).toBe(productScale(m(4)));
    expect(productScale(m(4))).toBeLessThan(3);
  });
});
