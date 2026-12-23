import { Button } from "@/components/ui/button";
import SimpleHeader from "@/components/layout/SimpleHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import DuckIcon from "@/components/icons/DuckIcon";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet";
import { ArrowUpRight } from "lucide-react";

const Mission = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const handleSignInClick = () => navigate('/signup');

  return (
    <>
      <Helmet>
        <title>our mission - heartlines | ai-powered relationship coaching</title>
        <meta name="description" content="empowering healthier relationships through ai-powered coaching and personalized insights. learn about our mission to make relationship guidance accessible to everyone." />
        <meta name="keywords" content="relationship coaching, ai coaching, healthy relationships, couples therapy, communication skills" />
      </Helmet>
      <div className="mission-page landing-page-scroll min-h-screen flex flex-col">
        <SimpleHeader user={user} activeTab="home" onSignInClick={handleSignInClick} hideSignInButton={true} />
        <main className="mission-content flex-1 w-full mx-auto">
          <section className="mission-opening" aria-labelledby="mission-title">
            <div className="mission-eyebrow-row">
              <p className="mission-label">our why</p>
              <span className="mission-attribution"><DuckIcon className="w-4 h-4" aria-hidden="true" /> powered by laurie ai</span>
            </div>
            <h1 id="mission-title" className="mission-headline font-brand">
              to build ai<br />that protects<br /><span className="mission-highlight">what's real.</span>
            </h1>
            <div className="mission-opening-note">
              <span className="mission-rule" aria-hidden="true" />
              <p>technology should bring us closer to the people we care about.<br className="hidden sm:block" /> not further from ourselves.</p>
            </div>
          </section>

          <section className="mission-chapter" aria-labelledby="moment-title">
            <div className="mission-chapter-heading">
              <p className="mission-label">our moment</p>
              <h2 id="moment-title" className="mission-section-title font-serif">ai is here.<br />let's make it human.</h2>
            </div>
            <div className="mission-prose">
              <p>we can't stop it and we can't ignore it. it writes our emails, drives our cars, curates our feeds, and finishes our thoughts.</p>
              <p>we built machines to sound human, and forgot how to be. technology promised connection. but left us scrolling for it.</p>
              <p>the world grew faster, brighter, louder. and somehow, lonelier.</p>
              <p>this is our moment. to build ai that protects what's real. to make privacy sacred again. to put community back at the center of progress.</p>
              <p>to design technology that remembers where it came from: classrooms that taught us to think, kitchen tables that taught us to listen, communities that taught us to care.</p>
            </div>
          </section>

          <aside className="mission-pullquote" aria-label="our belief">
            <p className="font-serif">because progress means nothing<br className="hidden md:block" /> if it forgets the people<br className="hidden md:block" /> it was meant to serve.</p>
          </aside>

          <section className="mission-chapter" aria-labelledby="heartlines-title">
            <div className="mission-chapter-heading">
              <p className="mission-label">what heartlines is</p>
              <h2 id="heartlines-title" className="mission-section-title font-serif">for messy,<br /><span className="italic">modern love.</span></h2>
              <p className="mission-side-note">the dms. the late-night texts.<br />the “can we talk?” moments.</p>
            </div>
            <div className="mission-prose">
              <p className="mission-prose-lead">the ai relationship coach for the messy middle.</p>
              <p>the quiet after a fight. the unread message. the “i miss you but don't know what to say” that hits before logic does.</p>
              <p>powered by laurie ai, heartlines helps you slow down, make sense of what you feel, and find the words before they get lost.</p>
              <p>with kai, your ai relationship coach, you can unpack what happened, see your patterns, and learn how to communicate without losing yourself.</p>
              <p>it's not therapy. it's not another app to scroll through. it's not a place to perform.</p>
              <p className="mission-prose-lead">it's where you figure out love while you're still feeling it.</p>
              <p>because true intimacy lives in the quiet moments we let ourselves be known.</p>
            </div>
          </section>

          <section className="mission-community" aria-labelledby="community-title">
            <p className="mission-label">from relationships to community</p>
            <h2 id="community-title" className="mission-community-title font-brand">stronger relationships.<br /><span className="mission-highlight">stronger communities.</span></h2>
            <div className="mission-community-copy">
              <div className="mission-prose">
                <p>laurie ai starts with that simple belief. we're working to bring it to life here in new york, partnering with the people who hold communities together: nonprofits, educators, caregivers, organizers.</p>
                <p>they will bring lived experience. we will bring tech and resources. together, we'll create ai that starts small, stays human, and acts with intention.</p>
              </div>
              <div className="mission-prose">
                <p>growth will mean inclusion. purpose will mean connection. when ai helps people connect, it won't erase our differences. it will help us understand them.</p>
                <p>we're building toward communities that remain compassionate, collaborative, and beautifully complex. a future where tech listens first, learns fast, and lifts entire communities.</p>
              </div>
            </div>
          </section>

          <section className="mission-closing" aria-labelledby="invitation-title">
            <p className="mission-label">what it's all for</p>
            <h2 id="invitation-title" className="mission-section-title font-serif">more connection.<br /><span className="italic">in real life.</span></h2>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
              <Button asChild size="lg" className="mission-primary-action rounded-full">
                <Link to="/profile">get started <ArrowUpRight aria-hidden="true" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="mission-secondary-action rounded-full">
                <Link to="/contact">partner with us <ArrowUpRight aria-hidden="true" /></Link>
              </Button>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </>
  );
};

export default Mission;
