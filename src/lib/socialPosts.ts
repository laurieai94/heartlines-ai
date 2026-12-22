// Instagram post studio: shared types, brand values and rules.
// Colours and fonts mirror the app's brand kit; do not add new ones here.
import bedroom from "@/assets/hero-carousel/bedroom-varied.jpg.asset.json";
import privacyCouch from "@/assets/hero-carousel/privacy-varied.jpg.asset.json";
import twoMenCouch from "@/assets/hero-carousel/partners-varied.jpg.asset.json";
import twoWomenCouch from "@/assets/hero-carousel/women-varied.jpg.asset.json";

export type PostType = "text_card" | "intro" | "thread" | "title_card" | "photo";
export type PostBackground = "burgundy" | "cream" | "coral";
export type PostStatus = "draft" | "approved" | "scheduled" | "posted";
export type ThreadMessage = { side: "left" | "right"; text: string; timestamp?: string; userInitial?: string };

export interface SocialPost {
  id: string;
  position: number;
  post_type: PostType;
  headline: string;
  subhead: string;
  show_subhead: boolean;
  thread_messages: ThreadMessage[];
  background: PostBackground;
  photo_key: string | null;
  caption: string;
  cta: string;
  unpaid_only: boolean;
  pinned: boolean;
  status: PostStatus;
  scheduled_for: string | null;
  posted_at: string | null;
}

export const POST_TYPES: { value: PostType; label: string }[] = [
  { value: "text_card", label: "Bold text card" },
  { value: "intro", label: "Intro with flip phone" },
  { value: "thread", label: "Text thread" },
  { value: "title_card", label: "2085 title card" },
  { value: "photo", label: "Couple photo" },
];

export const BACKGROUNDS: { value: PostBackground; label: string }[] = [
  { value: "burgundy", label: "Burgundy" },
  { value: "cream", label: "Creme" },
  { value: "coral", label: "Coral to rose" },
];

export const STATUSES: { value: PostStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "approved", label: "Approved" },
  { value: "scheduled", label: "Scheduled" },
  { value: "posted", label: "Posted" },
];

export const PHOTOS: Record<string, { label: string; url: string }> = {
  two_women_couch: { label: "Two women on the couch", url: twoWomenCouch.url },
  bedroom: { label: "Lived-in bedroom", url: bedroom.url },
  privacy_couch: { label: "Couple under the photo wall", url: privacyCouch.url },
  two_men_couch: { label: "Two men on the couch", url: twoMenCouch.url },
};

export const BRAND = {
  burgundy: "#660011",
  deep: "#3A0311",
  cream: "#FAF5F5",
  creme: "hsl(25 100% 97%)", // the app's --peach-50; background of "cream" posts
  gold: "#D2A679",
  coralGradient: "linear-gradient(135deg,#ff8a50,#ff7a70,#ff6b9d)",
  bubbleGradient: "linear-gradient(135deg,hsl(16 80% 62%),hsl(350 100% 70%))",
};

export const MAX_PINS = 3;

/** A thread whose label names Kai ("ask kai.") is a member asking and Kai answering: left bubbles are Kai's. */
export function isKaiThread(post: Pick<SocialPost, "post_type" | "headline">): boolean {
  return post.post_type === "thread" && /\bkai\b/i.test(post.headline);
}

/** Product demonstrations retain the existing thread storage; other series stay unchanged. */
export function isProductShot(post: Pick<SocialPost, "post_type" | "headline">): boolean {
  return isKaiThread(post) || (post.post_type === "thread" && /^inside heartlines\.?$/i.test(post.headline.trim()));
}

/** One or two messages fill the tile at full size; longer exchanges show the same screen smaller, so every tile of one length matches. */
export function productScale(messages: ThreadMessage[]): number {
  return messages.length <= 2 ? 3 : 2.25;
}
export function productInitial(messages: ThreadMessage[]): string {
  return messages.find((m) => m.userInitial)?.userInitial?.trim().slice(0, 1).toUpperCase() || "J";
}

export function productTimestamp(message: ThreadMessage): string {
  const time = message.timestamp && /^([01]\d|2[0-3]):[0-5]\d$/.test(message.timestamp) ? message.timestamp : "09:41";
  // Local wall time is intentional: fictional timestamps must not change by timezone.
  return `2026-01-01T${time}:00`;
}

export function duplicateProductPost(post: SocialPost, position: number): Partial<SocialPost> {
  const { id, ...copy } = post;
  return { ...copy, position, pinned: false, status: "draft", scheduled_for: null, posted_at: null,
    thread_messages: post.thread_messages.map((m) => ({ ...m })) };
}

/** Returns a plain-language reason the status change is not allowed, or null when it is. */
export function statusChangeError(
  current: PostStatus,
  next: PostStatus,
  scheduledFor: string | null,
): string | null {
  if (next === current) return null;
  if ((next === "scheduled" || next === "posted") && current === "draft") {
    return "Approve the post before scheduling or posting it.";
  }
  if (next === "scheduled" && !scheduledFor) {
    return "Pick a date before scheduling the post.";
  }
  return null;
}

/** Returns a reason the post cannot be pinned, or null when it can. */
export function pinError(posts: Pick<SocialPost, "id" | "pinned">[], id: string): string | null {
  const others = posts.filter((p) => p.pinned && p.id !== id).length;
  return others >= MAX_PINS ? "Only three posts can be pinned. Unpin one first." : null;
}

/** Profile order: pinned posts first, then the rest in their saved order. */
export function profileOrder<T extends Pick<SocialPost, "pinned" | "position">>(posts: T[]): T[] {
  return [...posts].sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
}
