import { forwardRef, type CSSProperties } from "react";
import { BRAND, PHOTOS, type SocialPost } from "@/lib/socialPosts";

export const CANVAS_W = 1080;
export const CANVAS_H = 1350;
const M = 96; // shared margin so every post lines up
const INTER = "Inter, system-ui, sans-serif";
const SHRIKHAND = "Shrikhand, Inter, system-ui, sans-serif";

type Draft = Pick<
  SocialPost,
  "post_type" | "headline" | "subhead" | "show_subhead" | "thread_messages" | "background" | "photo_key"
>;

const surface = (bg: Draft["background"]) =>
  bg === "cream"
    ? { background: BRAND.cream, color: BRAND.burgundy, label: "rgba(102,0,17,.7)" }
    : bg === "coral"
      ? { background: BRAND.coralGradient, color: BRAND.deep, label: "rgba(58,3,17,.75)" }
      : { background: BRAND.burgundy, color: BRAND.cream, label: BRAND.gold };

const gradientText: CSSProperties = {
  background: BRAND.coralGradient,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  padding: "0 .08em .12em 0",
};

const Wordmark = ({ size = 42, style }: { size?: number; style?: CSSProperties }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, ...style }}>
    <img src="/heartlines-icon.png" alt="" style={{ height: size + 2 }} />
    <span style={{ fontFamily: SHRIKHAND, fontSize: size, lineHeight: 1 }}>heartlines</span>
  </div>
);

const headlineSize = (text: string) => (text.length <= 30 ? 140 : text.length <= 48 ? 124 : 104);

/** The post at its real Instagram size (1080 x 1350). Scale it with PostPreview for display. */
export const PostCanvas = forwardRef<HTMLDivElement, { post: Draft }>(({ post }, ref) => {
  const s = surface(post.background);
  const sub = post.show_subhead && post.subhead ? post.subhead : "";
  const base: CSSProperties = {
    width: CANVAS_W,
    height: CANVAS_H,
    position: "relative",
    overflow: "hidden",
    fontFamily: INTER,
    background: s.background,
    color: s.color,
    textAlign: "left",
  };
  const footer = <Wordmark style={{ position: "absolute", right: M, bottom: 90 }} />;
  const center: CSSProperties = { position: "absolute", left: M, right: M, top: "50%", transform: "translateY(-55%)" };

  if (post.post_type === "photo") {
    const photo = post.photo_key ? PHOTOS[post.photo_key] : undefined;
    return (
      <div ref={ref} style={{ ...base, background: BRAND.deep, color: "#fff" }}>
        {photo && (
          <img src={photo.url} alt="" style={{ position: "absolute", inset: 0, width: CANVAS_W, height: CANVAS_H, objectFit: "cover" }} />
        )}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 300, background: "linear-gradient(to bottom,rgba(0,0,0,.6),rgba(0,0,0,0))" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 600, background: "linear-gradient(to top,rgba(0,0,0,.86) 0%,rgba(0,0,0,.7) 45%,rgba(0,0,0,0) 100%)" }} />
        <div style={{ position: "absolute", left: 72, top: 60, display: "flex", alignItems: "baseline", gap: 16 }}>
          <span style={{ fontFamily: SHRIKHAND, fontSize: 54, lineHeight: 1, ...gradientText }}>2085</span>
          <span style={{ fontSize: 27, whiteSpace: "nowrap" }}>what it’s all for.</span>
        </div>
        <Wordmark size={38} style={{ position: "absolute", right: 72, top: 64 }} />
        <div style={{ position: "absolute", left: 72, right: 60, bottom: 78 }}>
          <div style={{ fontWeight: 600, fontSize: 88, lineHeight: 1.05, letterSpacing: "-.03em", textShadow: "0 2px 18px rgba(0,0,0,.45)" }}>
            {post.headline}
          </div>
          {sub && <div style={{ fontSize: 40, marginTop: 20, opacity: 0.92 }}>{sub}</div>}
        </div>
      </div>
    );
  }

  if (post.post_type === "title_card") {
    return (
      <div ref={ref} style={base}>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingBottom: 60 }}>
          <div style={{ fontFamily: SHRIKHAND, fontSize: 330, lineHeight: 1, ...(post.background === "coral" ? {} : gradientText) }}>
            {post.headline}
          </div>
          {sub && <div style={{ fontSize: 50, marginTop: -40, whiteSpace: "nowrap", textAlign: "center" }}>{sub}</div>}
        </div>
        {footer}
      </div>
    );
  }

  if (post.post_type === "thread") {
    const left: CSSProperties =
      post.background === "cream" ? { background: BRAND.burgundy, color: BRAND.cream } : { background: BRAND.cream, color: BRAND.deep };
    const right: CSSProperties =
      post.background === "coral"
        ? { background: BRAND.burgundy, color: BRAND.cream }
        : { background: BRAND.bubbleGradient, color: BRAND.deep };
    return (
      <div ref={ref} style={base}>
        <div style={{ position: "absolute", left: M, top: M, fontSize: 32, fontWeight: 500, color: s.label }}>{post.headline}</div>
        <div style={{ position: "absolute", left: M, right: M, top: "50%", transform: "translateY(-50%)", display: "flex", flexDirection: "column", gap: 34 }}>
          {post.thread_messages.map((m, i) => (
            <div
              key={i}
              style={{
                maxWidth: "80%",
                padding: "32px 40px",
                borderRadius: 46,
                fontSize: 54,
                lineHeight: 1.25,
                alignSelf: m.side === "left" ? "flex-start" : "flex-end",
                ...(m.side === "left" ? { borderBottomLeftRadius: 10, ...left } : { borderBottomRightRadius: 10, fontWeight: 500, ...right }),
              }}
            >
              {m.text}
            </div>
          ))}
        </div>
        {footer}
      </div>
    );
  }

  if (post.post_type === "intro") {
    const meet = /^meet\s+/i.test(post.headline);
    return (
      <div ref={ref} style={base}>
        <img src="/heartlines-icon.png" alt="" style={{ position: "absolute", right: -210, top: 330, width: 1040 }} />
        <div style={{ position: "absolute", left: M, top: M, right: M }}>
          {meet && <div style={{ fontSize: 76, fontWeight: 600, letterSpacing: "-.02em" }}>meet</div>}
          <div style={{ fontFamily: SHRIKHAND, fontSize: 122, lineHeight: 1.05 }}>{post.headline.replace(/^meet\s+/i, "")}</div>
          {sub && <div style={{ fontSize: 52, fontWeight: 600, marginTop: 20, letterSpacing: "-.02em" }}>{sub}</div>}
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} style={base}>
      <div style={{ ...center, fontWeight: 600, fontSize: headlineSize(post.headline), lineHeight: 1.04, letterSpacing: "-.03em" }}>
        {post.headline}
        {sub && <div style={{ fontSize: 40, fontWeight: 400, lineHeight: 1.3, marginTop: 36, letterSpacing: 0 }}>{sub}</div>}
      </div>
      {footer}
    </div>
  );
});
PostCanvas.displayName = "PostCanvas";

/** A scaled-down, non-interactive view of the post. */
export const PostPreview = ({ post, width }: { post: Draft; width: number }) => {
  const scale = width / CANVAS_W;
  return (
    <div style={{ width, height: CANVAS_H * scale, overflow: "hidden", position: "relative" }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: CANVAS_W, height: CANVAS_H }}>
        <PostCanvas post={post} />
      </div>
    </div>
  );
};
