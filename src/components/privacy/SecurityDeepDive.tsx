import { memo } from "react";
import { Shield, Lock, Server, Eye, Key, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";

interface SecurityFeature {
  icon: React.ElementType;
  name: string;
  technical: string;
  meaning: string;
}

const securityFeatures: SecurityFeature[] = [
  {
    icon: Clock,
    name: "data export & account deletion",
    technical: "full data export available anytime in json format. deleting your account cancels any subscription and removes your conversations, profiles, memory and uploaded files. storage rules limit uploads and listings to your own folder. avatar images use public links so they can display in the app; anyone with an exact link can view that image.",
    meaning: "export all your data anytime, or delete your account and everything in it from your account page. you control your uploaded files. profile pictures are shared through public image links, so do not upload sensitive images."
  },
  {
    icon: Eye,
    name: "limited ai context",
    technical: "anthropic api calls are routed through edge functions. kai receives your messages and the profile answers you saved, including first names, as coaching context. your email address, password and payment details are not part of that context.",
    meaning: "kai, the ai coach, sees what you write and what you saved in your profiles, first names included, so the coaching is personal. kai does not get your email, password or payment details."
  },
  {
    icon: Key,
    name: "authentication security",
    technical: "supabase auth with jwt tokens, bcrypt password hashing (cost factor 10), automatic session rotation, and refresh token management.",
    meaning: "your password is never stored. only a mathematical fingerprint is saved, which can verify but not reveal it."
  },
  {
    icon: Shield,
    name: "row-level security (rls) & isolated storage",
    technical: "postgresql rls policies enforced on all tables, tied to auth.uid(). each user's data is logically isolated with foreign keys and cascade delete constraints.",
    meaning: "your data lives in its own locked compartment. other members can only ever reach their own. when you delete your account, everything tied to you is removed."
  },
  {
    icon: Lock,
    name: "encrypted transport & storage",
    technical: "tls encryption for all data in transit. stored data is encrypted at rest by our database provider.",
    meaning: "your conversations travel like sealed letters instead of postcards. stored data is kept encrypted by our database provider."
  },
  {
    icon: Server,
    name: "secure edge functions",
    technical: "api keys stored server-side in supabase edge functions environment variables, never exposed to the browser or network requests.",
    meaning: "your device never sees the keys to the kingdom. sensitive credentials stay locked on secure servers, away from malicious scripts."
  }
];

export const SecurityDeepDive = memo(() => {
  return (
    <section className="relative px-6 pt-4 lg:pt-6 pb-8 lg:pb-12 bg-gradient-to-b from-burgundy-950 via-burgundy-900 to-burgundy-900">
      <div className="max-w-7xl mx-auto">

        {/* Security Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {securityFeatures.map((feature, index) => (
            <Card 
              key={index}
              className="p-8 bg-burgundy-800/50 border-coral-500/20 hover:border-coral-400/40 transition-all duration-300 hover:scale-[1.01] shadow-lg hover:shadow-2xl hover:shadow-coral-500/10"
            >
              {/* Icon & Name */}
              <div className="flex items-start gap-3 mb-6 min-h-[80px]">
                <div className="p-2.5 rounded-lg bg-coral-500/10">
                  <feature.icon className="w-6 h-6 text-coral-400" />
                </div>
                <h3 className="text-lg font-medium text-coral-50 tracking-wide">
                  {feature.name}
                </h3>
              </div>

              {/* Technical Description */}
              <div className="mb-6">
                <div className="text-xs font-mono text-coral-300 mb-2 uppercase tracking-wider">
                  technical
                </div>
                <p className="text-sm text-coral-200/90 font-mono leading-relaxed">
                  {feature.technical}
                </p>
              </div>

              {/* Plain English */}
              <div>
                <div className="text-xs font-mono text-pink-300 mb-2 uppercase tracking-wider">
                  what this means
                </div>
                <p className="text-sm text-coral-50/90 leading-relaxed font-light">
                  {feature.meaning}
                </p>
              </div>
            </Card>
          ))}
        </div>

        {/* Additional Context */}
        <div className="mt-16 text-center">
          <Card className="inline-block p-6 bg-burgundy-800/30 border-coral-500/20">
            <p className="text-sm text-coral-100/80 max-w-2xl">
              <span className="font-semibold text-coral-400">transparency matters:</span> we're honest about our limitations too. heartlines is not hipaa compliant and should not be used for medical advice. 
              for security concerns, contact us at <span className="text-coral-300">security@heartlines.ai</span>
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
});
