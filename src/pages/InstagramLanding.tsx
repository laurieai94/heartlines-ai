import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import HeartlinesWordmark from "@/components/brand/HeartlinesWordmark";
import AIChatMessage from "@/components/chat/AIChatMessage";
import { BRAND } from "@/branding";
import { useAuth } from "@/contexts/AuthContext";
import { useWaitlistStatus } from "@/hooks/useWaitlistStatus";
import { STARTER_PROMPTS, readUtm, recordIgView, saveStarterDraft, trackIg, type IgPlacement, type StarterId } from "@/lib/igEntry";
import "./instagram-landing.css";

const TITLE = "it's complicated. let's talk about it. | heartlines";
const DESCRIPTION = "meet kai, your ai relationship coach for messy, modern love.";

// Illustrative only: written for this page, never taken from anyone's conversation.
const PREVIEW = [
  { type: "user", content: "the sex is incredible but we fight every three days." },
  { type: "ai", content: "when you make up, do you actually resolve anything, or just remember how much you want each other?" },
  { type: "user", content: "okay, that was personal." },
  { type: "ai", content: "chemistry can bring you back together. it doesn't necessarily tell you how to stay together." },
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

  return (
    <main className="ig-page bg-burgundy-800 text-foreground">
      <div className="ig-column">
        <header className="flex items-center justify-between">
          <HeartlinesWordmark size="sm" className="text-foreground" />
          {!user && (
            <Link to="/signin" state={{ returnTo: "/coach" }} onClick={() => clicked("sign_in")} className="ig-tap -mr-2 px-2 text-sm text-foreground/75 underline-offset-4 hover:underline">
              sign in
            </Link>
          )}
        </header>

        <section aria-labelledby="ig-title" className="mt-7">
          <h1 id="ig-title" className="ig-headline font-playfair font-normal tracking-tight">
            <span className="block">it's complicated.</span>
            <span className="block bg-gradient-to-r from-coral-300 via-pink-400 to-coral-400 bg-clip-text pb-1 text-transparent">let's talk about it.</span>
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">{DESCRIPTION}</p>
          <Link to="/coach" onClick={() => clicked("hero")} data-testid="ig-cta" className="ig-cta questionnaire-button-primary mt-5">
            {ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        <section aria-label="a little preview of a conversation with kai" className="ig-preview mt-7">
          <div className="ig-preview-head">
            <Avatar className="h-8 w-8 border border-foreground/30">
              <AvatarImage src={BRAND.coach.avatarSrc} alt={BRAND.coach.name} className="object-cover" />
              <AvatarFallback delayMs={Infinity} className="bg-burgundy-700" />
            </Avatar>
            <span className="text-sm font-semibold">{BRAND.coach.name}</span>
            <span className="ml-auto text-[11px] tracking-[0.08em] text-foreground/60">a little preview</span>
          </div>
          <div role="list" className="ig-preview-messages">
            {PREVIEW.map((message, index) => (
              <AIChatMessage key={index} message={{ id: index + 1, type: message.type, content: message.content, timestamp: PREVIEW_TIME }} />
            ))}
          </div>
        </section>

        {!waitlisted && (
          <section aria-labelledby="ig-starters" className="mt-6">
            <h2 id="ig-starters" className="text-sm text-foreground/70">or start with one of these. it lands in your message box, you hit send.</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <li key={prompt.id}>
                  <Link to="/coach" onClick={() => pickStarter(prompt.id)} className="ig-chip">{prompt.text}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-9 space-y-3 text-foreground/70">
          <p className="font-playfair text-lg text-foreground/90">come as you are. love how you love.</p>
          <p className="text-xs leading-relaxed">
            kai is an ai coach, not a therapist, and not a crisis service. if you're in danger or thinking about hurting yourself, contact local emergency services.
          </p>
          <nav aria-label="heartlines links" className="-ml-2 flex flex-wrap text-xs">
            <Link to="/mission" className="ig-tap px-2 underline-offset-4 hover:underline">about</Link>
            <Link to="/privacy-and-security" className="ig-tap px-2 underline-offset-4 hover:underline">privacy</Link>
            <Link to="/terms" className="ig-tap px-2 underline-offset-4 hover:underline">terms</Link>
          </nav>
          <p className="text-[11px] text-foreground/50">{BRAND.tagline}</p>
        </footer>
      </div>
    </main>
  );
};

export default InstagramLanding;
