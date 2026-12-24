import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import HeartlinesWordmark from "@/components/brand/HeartlinesWordmark";
import flipPhone from "@/assets/flip-phone.svg";
import AIChatMessage from "@/components/chat/AIChatMessage";
import { BRAND } from "@/branding";
import { useAuth } from "@/contexts/AuthContext";
import { useWaitlistStatus } from "@/hooks/useWaitlistStatus";
import { STARTER_PROMPTS, igEntryDestination, readUtm, recordIgView, saveStarterDraft, trackIg, type IgPlacement, type StarterId } from "@/lib/igEntry";
import "./instagram-landing.css";

const TITLE = "somewhere between i love you and what the fuck. | heartlines";
const DESCRIPTION = "your ai relationship coach for messy, modern love.";

// Illustrative only: written for this page, never taken from anyone's conversation.
const PREVIEW = [
  { type: "user", content: "the sex is incredible but we fight every three days." },
  { type: "ai", content: "what actually changes after you make up?" },
  { type: "user", content: "nothing. we just have sex." },
  { type: "ai", content: "so you're reconnecting. but are you repairing?" },
] as const;
const PREVIEW_TIME = new Date(2026, 0, 1, 21, 41).toISOString();

/** Sets this page's own title and keeps the campaign copy out of search results while it is open. */
const usePageHead = () => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = TITLE;
    const changed: Array<[HTMLMetaElement, string | null, boolean]> = [];
    const set = (attribute: "name" | "property", key: string, content: string) => {
      let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      const created = !tag;
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(attribute, key);
        document.head.appendChild(tag);
      }
      changed.push([tag, tag.getAttribute("content"), created]);
      tag.setAttribute("content", content);
    };
    set("name", "robots", "noindex, follow");
    set("name", "description", DESCRIPTION);
    set("property", "og:title", TITLE);
    set("property", "og:description", DESCRIPTION);
    set("name", "twitter:title", TITLE);
    set("name", "twitter:description", DESCRIPTION);
    return () => {
      document.title = previousTitle;
      for (const [tag, content, created] of changed) {
        if (created) tag.remove();
        else if (content !== null) tag.setAttribute("content", content);
      }
    };
  }, []);
};

const InstagramLanding = () => {
  const { user } = useAuth();
  const { waitlistActive, loading: waitlistLoading } = useWaitlistStatus();
  const { search } = useLocation();
  const viewed = useRef(false);
  usePageHead();

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    void recordIgView(search);
  }, [search]);

  const clicked = (placement: IgPlacement) => void trackIg("project.ig_cta_clicked", { placement, ...readUtm(search) });
  const pickStarter = (id: StarterId) => {
    saveStarterDraft(id);
    clicked("starter");
  };

  // Members go straight to the chat; the free label only shows while new accounts can actually be opened.
  const waitlisted = !user && !waitlistLoading && waitlistActive;
  const ctaLabel = waitlisted ? "join the waitlist" : user ? "talk to kai" : "talk to kai for free";
  const entryDestination = igEntryDestination(!!user);

  return (
    <main className="ig-page bg-burgundy-800 text-foreground">
      <div className="ig-column">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={flipPhone} alt="" aria-hidden="true" className="h-8 w-8 object-contain" />
            <HeartlinesWordmark size="sm" className="text-foreground" />
          </div>
          {!user && (
            <Link to="/signin" state={{ returnTo: "/coach" }} onClick={() => clicked("sign_in")} className="ig-tap -mr-2 px-2 text-sm text-foreground/75 underline-offset-4 hover:underline">
              sign in
            </Link>
          )}
        </header>

        <section aria-labelledby="ig-title" className="mt-4">
          <h1 id="ig-title" className="ig-headline font-playfair font-normal tracking-tight">
            <span className="ig-headline-lead block">somewhere between</span>
            <span className="block">i love you</span>
            <span className="ig-headline-accent block">and what the fuck.</span>
          </h1>
          <p className="mt-3 text-base leading-snug text-foreground/85">{DESCRIPTION}</p>
          <Link to={entryDestination} onClick={() => clicked("hero")} data-testid="ig-cta" className="ig-cta mt-4">
            {ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="flex justify-center">
            <Link to="/privacy-and-security" className="ig-tap ig-privacy px-2 text-[12px] text-foreground/75 underline underline-offset-4">how we handle your privacy</Link>
          </div>
        </section>

        <section aria-label="a little preview of a conversation with kai" className="ig-preview mt-1">
          <div className="ig-preview-head">
            <Avatar className="h-8 w-8 border border-foreground/30">
              <AvatarImage src={BRAND.coach.avatarSrc} alt={BRAND.coach.name} className="object-cover" />
              <AvatarFallback delayMs={Infinity} className="bg-burgundy-700" />
            </Avatar>
            <span className="text-sm font-semibold">{BRAND.coach.name}</span>
            <span className="ml-auto text-[10px] tracking-[0.04em] text-foreground/65">a little preview</span>
          </div>
          <div role="list" className="ig-preview-messages">
            {PREVIEW.map((message, index) => (
              <AIChatMessage key={index} message={{ id: index + 1, type: message.type, content: message.content, timestamp: PREVIEW_TIME }} />
            ))}
          </div>
          {/* One link stretched over the whole card, so the preview is a single tap target with no controls inside it. */}
          <Link to={entryDestination} onClick={() => clicked("preview")} data-testid="ig-preview-link" className="ig-preview-open">
            <span>{waitlisted ? "join the waitlist" : "your turn"}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>

        {!waitlisted && (
          <section aria-labelledby="ig-starters" className="mt-5">
            <h2 id="ig-starters" className="font-playfair text-lg text-foreground/90">what's on your mind?</h2>
            <ul className="mt-2.5 space-y-2">
              {STARTER_PROMPTS.map((prompt) => (
                <li key={prompt.id}>
                  <Link to={entryDestination} onClick={() => pickStarter(prompt.id)} className="ig-chip">
                    <span>{prompt.text}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-coral-300" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-6 space-y-2 text-foreground/80">
          <p className="text-[13px] leading-relaxed">
            kai is an ai coach, not a therapist, and not a crisis service. if you're in danger or thinking about hurting yourself, contact local emergency services.
          </p>
          <nav aria-label="heartlines links" className="-ml-2 flex flex-wrap text-[13px]">
            <Link to="/mission" className="ig-tap px-2 underline-offset-4 hover:underline">about</Link>
            <Link to="/privacy-and-security" className="ig-tap px-2 underline-offset-4 hover:underline">privacy</Link>
            <Link to="/terms" className="ig-tap px-2 underline-offset-4 hover:underline">terms</Link>
          </nav>
          <p className="text-[11px] text-foreground/65">{BRAND.tagline}</p>
        </footer>
      </div>
    </main>
  );
};

export default InstagramLanding;
