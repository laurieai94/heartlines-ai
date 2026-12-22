import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toBlob } from "html-to-image";
import { ArrowLeft, Copy, Download, Loader2, Pin, Plus, Shield, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useIsAdmin } from "@/hooks/useUserRole";
import { useAddSocialPost, useDeleteSocialPost, useSaveSocialPost, useSocialPosts } from "@/hooks/useSocialPosts";
import { CANVAS_H, CANVAS_W, PostCanvas, PostPreview } from "@/components/studio/PostCanvas";
import { getPostFontCss } from "@/lib/postImageFonts";
import {
  BACKGROUNDS,
  PHOTOS,
  POST_TYPES,
  STATUSES,
  isProductShot,
  productInitial,
  duplicateProductPost,
  pinError,
  profileOrder,
  statusChangeError,
  type SocialPost,
  type ThreadMessage,
} from "@/lib/socialPosts";

const selectClass =
  "w-full h-10 rounded-md border border-white/20 bg-white/10 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-coral-400 [&>option]:text-black";
const fieldClass = "bg-white/10 border-white/20 text-white placeholder:text-white/40";

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "No date yet";

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
};

const StatusBadge = ({ status }: { status: SocialPost["status"] }) => (
  <span className="rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
    {STATUSES.find((s) => s.value === status)?.label}
  </span>
);

/** Holds a product export until Kai's portraits have loaded and the text fitting has stopped changing. */
async function waitForProductShot(node: HTMLElement, portraits: number) {
  const deadline = Date.now() + 8000;
  let last = "";
  let stable = 0;
  while (Date.now() < deadline) {
    const images = Array.from(node.querySelectorAll("img"));
    const ready = images.length >= portraits && images.every((img) => img.complete && img.naturalWidth > 0);
    const state = `${node.dataset.productSize}|${node.dataset.productFits}`;
    stable = state === last ? stable + 1 : 0;
    last = state;
    if (ready && stable >= 3) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("Kai's portrait is still loading. Try the download again in a moment.");
}

const Studio = () => {
  const navigate = useNavigate();
  const { isAdmin, isLoading: isLoadingAdmin } = useIsAdmin();
  const { data: posts = [], isLoading, error } = useSocialPosts(isAdmin);
  const save = useSaveSocialPost();
  const add = useAddSocialPost();
  const remove = useDeleteSocialPost();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get("post");
  const selected = posts.find((p) => p.id === selectedId) ?? null;
  const [draft, setDraft] = useState<SocialPost | null>(null);
  const [exporting, setExporting] = useState(false);
  const [fullPreview, setFullPreview] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(selected ? { ...selected, thread_messages: selected.thread_messages.map((m) => ({ ...m })) } : null);
    // Reload the form only when another post is opened or the saved copy changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, selected && JSON.stringify(selected)]);

  const grid = useMemo(() => profileOrder(posts), [posts]);
  const planner = useMemo(
    () =>
      [...posts].sort((a, b) => {
        if (a.scheduled_for && b.scheduled_for) return a.scheduled_for.localeCompare(b.scheduled_for);
        if (a.scheduled_for) return -1;
        if (b.scheduled_for) return 1;
        return a.position - b.position;
      }),
    [posts],
  );

  const open = (id: string | null) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set("post", id);
      else next.delete("post");
      return next;
    });

  if (!isLoadingAdmin && !isAdmin) {
    return (
      <div className="min-h-screen bg-burgundy-800 flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Shield className="w-16 h-16 text-pink-300 mx-auto" />
          <h1 className="text-2xl font-bold text-white">Access Denied</h1>
          <p className="text-white/60">You don't have permission to view this page.</p>
          <Button onClick={() => navigate("/profile")} className="bg-gradient-to-r from-pink-500 to-coral-500 hover:from-pink-600 hover:to-coral-600">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  if (isLoadingAdmin || isLoading) {
    return (
      <div className="min-h-screen bg-burgundy-800 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-coral-400" />
      </div>
    );
  }

  const set = <K extends keyof SocialPost>(key: K, value: SocialPost[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const setMessage = (i: number, patch: Partial<ThreadMessage>) =>
    setDraft((d) => (d ? { ...d, thread_messages: d.thread_messages.map((m, j) => (j === i ? { ...m, ...patch } : m)) } : d));

  const handleSave = async () => {
    if (!draft || !selected) return;
    const statusProblem = statusChangeError(selected.status, draft.status, draft.scheduled_for);
    if (statusProblem) return toast.error(statusProblem);
    if (draft.pinned && !selected.pinned) {
      const pinProblem = pinError(posts, draft.id);
      if (pinProblem) return toast.error(pinProblem);
    }
    const { id, ...patch } = draft;
    try {
      await save.mutateAsync({ id, patch });
      toast.success("Post saved");
    } catch (e) {
      toast.error((e as Error).message || "The post could not be saved");
    }
  };

  const handleDownload = async () => {
    if (!exportRef.current || !draft) return;
    setExporting(true);
    try {
      await document.fonts.ready;
      await Promise.all(Array.from(exportRef.current.querySelectorAll("img")).map((img) => img.decode()));
      if (isProductShot(draft)) await waitForProductShot(exportRef.current, 1 + draft.thread_messages.filter((m) => m.side === "left").length);
      if (isProductShot(draft) && exportRef.current.dataset.productFits !== "true") {
        throw new Error("The conversation is too long for one tile. Shorten it or split it into another post; no messages will be cut off.");
      }
      const fontEmbedCSS = await getPostFontCss();
      const blob = await toBlob(exportRef.current, { width: CANVAS_W, height: CANVAS_H, pixelRatio: 1, cacheBust: false, fontEmbedCSS });
      if (!blob) throw new Error("empty image");
      downloadBlob(blob, `heartlines-post-${draft.position}.png`);
    } catch (e) {
      toast.error((e as Error).message || "The image could not be made. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const handleCopy = async () => {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText([draft.caption, draft.cta].filter(Boolean).join("\n\n"));
      toast.success("Caption copied");
    } catch {
      toast.error("Copy failed. Select the caption and copy it by hand.");
    }
  };

  const handleAdd = async () => {
    try {
      const id = await add.mutateAsync({
        position: Math.max(0, ...posts.map((p) => p.position)) + 1,
        post_type: "text_card",
        headline: "new post",
        background: "cream",
      });
      open(id);
    } catch (e) {
      toast.error((e as Error).message || "The post could not be added");
    }
  };

  const handleDelete = async () => {
    if (!selected || !window.confirm("Remove this post from the studio? This cannot be undone.")) return;
    try {
      await remove.mutateAsync(selected.id);
      open(null);
      toast.success("Post removed");
    } catch (e) {
      toast.error((e as Error).message || "The post could not be removed");
    }
  };

  const handleDuplicate = async () => {
    if (!draft) return;
    try {
      const id = await add.mutateAsync(duplicateProductPost(draft, Math.max(0, ...posts.map((p) => p.position)) + 1));
      open(id);
      toast.success("Product demonstration duplicated as a new draft");
    } catch (e) {
      toast.error((e as Error).message || "The post could not be duplicated");
    }
  };

  return (
    <div className="min-h-screen bg-burgundy-800 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-200 via-coral-200 to-pink-200 bg-clip-text text-transparent mb-2">Post studio</h1>
            <p className="text-white/80">Your Instagram posts, captions and dates. You post them yourself.</p>
          </div>
          <Button asChild variant="ghost" className="text-white hover:text-white hover:bg-white/10">
            <Link to="/admin">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to admin
            </Link>
          </Button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-400/30 rounded-lg p-4">
            <p className="text-red-200 text-sm">The posts could not be loaded: {(error as Error).message}</p>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <section className="space-y-6" aria-label="Profile grid">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Profile grid</h2>
              <Button onClick={handleAdd} disabled={add.isPending} size="sm" className="bg-white/10 text-white hover:bg-white/20">
                <Plus className="w-4 h-4 mr-1" />
                Add post
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {grid.map((p) => (
                <div
                  key={p.id}
                  className={`relative block overflow-hidden rounded-sm ring-2 transition ${p.id === selectedId ? "ring-coral-400" : "ring-transparent hover:ring-white/40"}`}
                >
                  <div aria-hidden="true" {...({ inert: "" } as any)}><GridTile post={p} /></div>
                  <span className="flex items-center justify-between gap-1 bg-black/30 px-1.5 py-1 text-[11px] text-white">
                    <span>
                      {p.position} · {STATUSES.find((s) => s.value === p.status)?.label}
                    </span>
                    {p.pinned && <Pin className="h-3 w-3" aria-label="Pinned" />}
                  </span>
                  <button type="button" onClick={() => open(p.id)} aria-label={`Open post ${p.position}`} className="absolute inset-0 w-full h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral-400" />
                </div>
              ))}
            </div>

            <div>
              <h2 className="text-lg font-semibold text-white mb-3">Planner</h2>
              <ul className="divide-y divide-white/10 rounded-lg border border-white/10 bg-white/5">
                {planner.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => open(p.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-white/5">
                      <span className="w-6 text-sm text-white/50">{p.position}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-white">
                          {p.post_type === "thread" ? p.thread_messages[0]?.text ?? p.headline : p.headline}
                        </span>
                        <span className="block text-xs text-white/60">{formatDate(p.scheduled_for)}</span>
                      </span>
                      {p.unpaid_only && <span className="rounded-full border border-white/30 px-2 py-0.5 text-[11px] text-white/80">unpaid only</span>}
                      <StatusBadge status={p.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section aria-label="Post editor">
            {!draft ? (
              <div className="rounded-lg border border-dashed border-white/20 p-10 text-center text-white/70">
                Pick a post from the grid to review its image, caption and date.
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-md shadow-xl">
                    <PostPreview post={draft} width={300} />
                  </div>
                  <Button onClick={handleDownload} disabled={exporting} className="w-full bg-gradient-to-r from-pink-500 to-coral-500 hover:from-pink-600 hover:to-coral-600 text-white">
                    {exporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                    Download image
                  </Button>
                  <Button onClick={handleCopy} variant="ghost" className="w-full bg-white/10 text-white hover:bg-white/20 hover:text-white">
                    <Copy className="w-4 h-4 mr-2" />
                    Copy caption
                  </Button>
                  {isProductShot(draft) && <>
                    <p className="text-xs text-white/60">Fictional demo only. Headlines belong in the caption. Long exchanges must be split, never cut off.</p>
                    <Button onClick={() => setFullPreview(true)} className="w-full bg-white/10 text-white hover:bg-white/20">Full-resolution preview</Button>
                    <Button onClick={handleDuplicate} disabled={add.isPending} className="w-full bg-white/10 text-white hover:bg-white/20">Duplicate creative</Button>
                  </>}
                </div>

                <div className="space-y-4 text-white">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="post-type" className="text-white/80">Type</Label>
                      <select id="post-type" className={selectClass} value={draft.post_type} onChange={(e) => set("post_type", e.target.value as SocialPost["post_type"])}>
                        {POST_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                    {draft.post_type === "photo" ? (
                      <div>
                        <Label htmlFor="post-photo" className="text-white/80">Photo</Label>
                        <select id="post-photo" className={selectClass} value={draft.photo_key ?? ""} onChange={(e) => set("photo_key", e.target.value || null)}>
                          {Object.entries(PHOTOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                        </select>
                      </div>
                    ) : !isProductShot(draft) ? (
                      <div>
                        <Label htmlFor="post-bg" className="text-white/80">Background</Label>
                        <select id="post-bg" className={selectClass} value={draft.background} onChange={(e) => set("background", e.target.value as SocialPost["background"])}>
                          {BACKGROUNDS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                        </select>
                      </div>
                    ) : <p className="text-xs text-white/60 self-center">Authentic burgundy product interface</p>}
                  </div>

                  {!isProductShot(draft) && <div>
                    <Label htmlFor="post-headline" className="text-white/80">{draft.post_type === "thread" ? "Label" : "Words on the image"}</Label>
                    <Textarea id="post-headline" rows={2} className={fieldClass} value={draft.headline} onChange={(e) => set("headline", e.target.value)} />
                  </div>}

                  {isProductShot(draft) && <div>
                    <Label htmlFor="demo-initial" className="text-white/80">Fictional user initial</Label>
                    <Input id="demo-initial" maxLength={1} className={fieldClass} value={productInitial(draft.thread_messages)} onChange={(e) => set("thread_messages", draft.thread_messages.map((m) => ({ ...m, userInitial: e.target.value })))} />
                  </div>}

                  {draft.post_type === "thread" ? (
                    <div className="space-y-2">
                      <Label className="text-white/80">Messages</Label>
                      {draft.thread_messages.map((m, i) => (
                        <div key={i} className="flex gap-2">
                          <select aria-label={`Message ${i + 1} side`} className={`${selectClass} w-28 shrink-0`} value={m.side} onChange={(e) => setMessage(i, { side: e.target.value as ThreadMessage["side"] })}>
                            <option value="left">{isProductShot(draft) ? "Kai" : "Left"}</option>
                            <option value="right">{isProductShot(draft) ? "Member" : "Right"}</option>
                          </select>
                          <div className="min-w-0 flex-1 space-y-2">
                            <Textarea aria-label={`Message ${i + 1}`} rows={3} className={fieldClass} value={m.text} onChange={(e) => setMessage(i, { text: e.target.value })} />
                            {isProductShot(draft) && <Input type="time" aria-label={`Message ${i + 1} timestamp`} className={`${fieldClass} [color-scheme:dark]`} value={m.timestamp ?? "09:41"} onChange={(e) => setMessage(i, { timestamp: e.target.value })} />}
                          </div>
                          <Button type="button" variant="ghost" size="icon" aria-label={`Remove message ${i + 1}`} className="shrink-0 text-white hover:bg-white/10 hover:text-white" onClick={() => set("thread_messages", draft.thread_messages.filter((_, j) => j !== i))}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button type="button" size="sm" className="bg-white/10 text-white hover:bg-white/20" onClick={() => set("thread_messages", [...draft.thread_messages, { side: isProductShot(draft) ? (draft.thread_messages.at(-1)?.side === "right" ? "left" : "right") : (draft.thread_messages.length % 2 ? "right" : "left"), text: "", ...(isProductShot(draft) ? { userInitial: productInitial(draft.thread_messages), timestamp: "09:41" } : {}) }])}>
                        <Plus className="w-4 h-4 mr-1" />
                        Add message
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <Label htmlFor="post-subhead" className="text-white/80">Sub-line</Label>
                      <Input id="post-subhead" className={fieldClass} value={draft.subhead} onChange={(e) => set("subhead", e.target.value)} />
                      <label className="mt-2 flex items-center gap-2 text-sm text-white/80">
                        <input type="checkbox" checked={draft.show_subhead} onChange={(e) => set("show_subhead", e.target.checked)} />
                        Show the sub-line on the image
                      </label>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="post-caption" className="text-white/80">Caption</Label>
                    <Textarea id="post-caption" rows={4} className={fieldClass} value={draft.caption} onChange={(e) => set("caption", e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="post-cta" className="text-white/80">Sign-off line</Label>
                    <Input id="post-cta" className={fieldClass} value={draft.cta} onChange={(e) => set("cta", e.target.value)} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="post-status" className="text-white/80">Status</Label>
                      <select id="post-status" className={selectClass} value={draft.status} onChange={(e) => set("status", e.target.value as SocialPost["status"])}>
                        {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="post-date" className="text-white/80">Date to post</Label>
                      <Input id="post-date" type="datetime-local" className={`${fieldClass} [color-scheme:dark]`} value={toLocalInput(draft.scheduled_for)} onChange={(e) => set("scheduled_for", e.target.value ? new Date(e.target.value).toISOString() : null)} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={draft.pinned} onChange={(e) => set("pinned", e.target.checked)} />
                      Pin to the top of the profile
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={draft.unpaid_only} onChange={(e) => set("unpaid_only", e.target.checked)} />
                      Unpaid only (never run as an ad)
                    </label>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Button onClick={handleSave} disabled={save.isPending} className="bg-gradient-to-r from-pink-500 to-coral-500 hover:from-pink-600 hover:to-coral-600 text-white">
                      {save.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Save post
                    </Button>
                    <Button onClick={handleDelete} variant="ghost" className="text-white/70 hover:bg-white/10 hover:text-white">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {draft && isProductShot(draft) && <Dialog open={fullPreview} onOpenChange={setFullPreview}>
        <DialogContent className="max-w-[1160px] w-[calc(100vw-2rem)] overflow-auto bg-burgundy-800 text-white">
          <DialogTitle>Full-resolution product creative</DialogTitle>
          <DialogDescription className="text-white/70">1080 × 1350 pixels. Scroll to inspect the artwork at its actual size.</DialogDescription>
          <PostPreview post={draft} width={1080} />
        </DialogContent>
      </Dialog>}

      {/* Full-size copy used only to make the downloaded image. */}
      {draft && (
        <div aria-hidden style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
          <PostCanvas ref={exportRef} post={draft} />
        </div>
      )}
    </div>
  );
};

/** A grid tile that fills its column, whatever the screen width. */
const GridTile = ({ post }: { post: SocialPost }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}>
      {width > 0 && <PostPreview post={post} width={width} />}
    </div>
  );
};

export default Studio;
