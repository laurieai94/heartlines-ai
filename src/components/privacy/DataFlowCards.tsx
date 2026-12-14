import { memo } from "react";
import { Upload, Lock, Database, Sparkles, UserCheck, Settings } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

interface FlowStep {
  icon: React.ElementType;
  number: number;
  title: string;
  description: string;
  details: string[];
}

const flowSteps: FlowStep[] = [
  {
    icon: Upload,
    number: 1,
    title: "you create",
    description: "your relationship journey begins with your input",
    details: [
      "complete your personal profile and questionnaire",
      "share your relationship goals and challenges",
      "upload optional profile photo to your secure storage",
      "all entries saved with your unique user id"
    ]
  },
  {
    icon: Lock,
    number: 2,
    title: "secure transit",
    description: "your data travels through encrypted channels",
    details: [
      "https/tls 1.2+ encryption for all data in motion",
      "no plaintext transmission - ever",
      "encrypted connections between your device and our servers",
      "secure websocket connections for real-time features"
    ]
  },
  {
    icon: Database,
    number: 3,
    title: "protected storage",
    description: "data lands in a fortress designed for privacy",
    details: [
      "postgresql database with row-level security (rls)",
      "aes-256 encryption at rest for all stored data",
      "your data isolated from other users via rls policies",
      "backups handled by our database provider"
    ]
  },
  {
    icon: Sparkles,
    number: 4,
    title: "ai processing",
    description: "intelligent coaching without compromising privacy",
    details: [
      "conversations routed through secure edge functions",
      "anthropic receives your messages and saved profile context, including first names, but not your email, password or payment details",
      "ai responses generated based on conversation patterns",
      "under anthropic's commercial api terms, your conversations are not used to train their models"
    ]
  },
  {
    icon: UserCheck,
    number: 5,
    title: "you control",
    description: "ultimate power over your digital footprint",
    details: [
      "choose whether analytics cookies are used",
      "delete your entire account and its data anytime",
      "export your data in standard formats",
      "privacy settings managed entirely by you"
    ]
  }
];

export const DataFlowCards = memo(() => {
  return (
    <section className="px-6 pt-6 pb-12 lg:pt-8 lg:pb-16">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="font-brand text-4xl lg:text-5xl font-bold mb-6 bg-gradient-to-r from-coral-400 via-coral-300 to-pink-300 bg-clip-text text-transparent">
            how your data flows
          </h2>
          <p className="text-xl text-coral-100/80 max-w-3xl mx-auto">
            from the moment you type to when it's stored or deleted
          </p>
        </div>

        {/* Flow Steps */}
        <div className="relative">
          {/* Desktop Connecting Line */}
          <div className="hidden lg:block absolute top-20 left-0 right-0 h-0.5 bg-gradient-to-r from-coral-500/20 via-coral-400/40 to-coral-500/20" />
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 relative">
            {flowSteps.map((step, index) => (
              <div key={index} className="relative">
                {/* Mobile Connecting Arrow */}
                {index < flowSteps.length - 1 && (
                  <div className="lg:hidden absolute left-1/2 -bottom-4 transform -translate-x-1/2 translate-y-full">
                    <div className="w-0.5 h-8 bg-gradient-to-b from-coral-400/40 to-transparent" />
                  </div>
                )}

                <Card className="relative p-6 bg-gradient-to-br from-coral-500/10 to-pink-500/5 border-coral-500/30 hover:border-coral-400/50 transition-all duration-300 hover:scale-[1.05] h-full">
                  {/* Number Badge */}
                  <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-gradient-to-br from-coral-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                    {step.number}
                  </div>

                  {/* Icon */}
                  <div className="mb-4 p-3 rounded-xl bg-coral-500/20 inline-block">
                    <step.icon className="w-8 h-8 text-coral-400" />
                  </div>

                  {/* Title */}
                  <h3 className="text-xl font-bold mb-2 text-coral-50">
                    {step.title}
                  </h3>

                  {/* Description */}
                  <p className="text-sm text-coral-100/90 mb-4">
                    {step.description}
                  </p>

                  {/* Details */}
                  <ul className="space-y-2">
                    {step.details.map((detail, idx) => (
                      <li key={idx} className="text-xs text-coral-200/80 flex items-start gap-2">
                        <span className="text-coral-400 mt-1">•</span>
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            ))}
          </div>

          {/* Desktop/Tablet CTA Buttons - centered below cards */}
          <div className="hidden md:flex flex-row gap-6 justify-center items-center mt-12">
            <Link to="/account?tab=security">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-burgundy-500 to-burgundy-600 rounded-full opacity-75 blur-xl group-hover:opacity-100 transition-opacity duration-300" />
                <Button className="relative bg-burgundy-600/90 text-white rounded-full text-lg px-8 py-6 border-2 border-white/40 backdrop-blur-sm overflow-hidden hover:bg-burgundy-500/90 transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-burgundy-500/50 whitespace-nowrap"
                  style={{
                    boxShadow: '0 0 40px rgba(139, 25, 53, 0.4), 0 8px 32px rgba(139, 25, 53, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                  }}>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute inset-0 animate-shimmer" style={{
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.4) 50%, transparent 100%)',
                      backgroundSize: '200% 100%'
                    }} />
                  </div>
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <Settings className="w-5 h-5" />
                    manage privacy settings
                  </span>
                </Button>
              </div>
            </Link>
            <Link to="/">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-coral-400 via-pink-500 to-coral-500 rounded-full opacity-90 blur-xl group-hover:opacity-100 transition-opacity duration-300" />
                <Button className="relative bg-gradient-to-r from-coral-400 to-pink-500 hover:from-coral-300 hover:to-pink-400 text-white rounded-full text-lg px-8 py-6 border-2 border-white/40 backdrop-blur-sm overflow-hidden transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-coral-500/50 whitespace-nowrap"
                  style={{
                    boxShadow: '0 0 60px rgba(255, 107, 157, 0.5), 0 8px 32px rgba(255, 107, 157, 0.6), 0 4px 16px rgba(255, 138, 80, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                  }}>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute inset-0 animate-shimmer" style={{
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.4) 50%, transparent 100%)',
                      backgroundSize: '200% 100%'
                    }} />
                  </div>
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    get started free
                  </span>
                </Button>
              </div>
            </Link>
          </div>

          {/* Mobile CTA Buttons - centered below */}
          <div className="md:hidden flex flex-col gap-4 items-center mt-8">
            <Link to="/account?tab=security" className="w-full max-w-sm">
              <div className="relative group w-full">
                <div className="absolute -inset-1 bg-gradient-to-r from-burgundy-500 to-burgundy-600 rounded-full opacity-75 blur-xl group-hover:opacity-100 transition-opacity duration-300" />
                <Button className="relative w-full bg-burgundy-600/90 text-white rounded-full text-lg px-8 py-6 border-2 border-white/40 backdrop-blur-sm overflow-hidden hover:bg-burgundy-500/90 transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-burgundy-500/50"
                  style={{
                    boxShadow: '0 0 40px rgba(139, 25, 53, 0.4), 0 8px 32px rgba(139, 25, 53, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                  }}>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute inset-0 animate-shimmer" style={{
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.4) 50%, transparent 100%)',
                      backgroundSize: '200% 100%'
                    }} />
                  </div>
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <Settings className="w-5 h-5" />
                    manage privacy settings
                  </span>
                </Button>
              </div>
            </Link>
            <Link to="/" className="w-full max-w-sm">
              <div className="relative group w-full">
                <div className="absolute -inset-1 bg-gradient-to-r from-coral-400 via-pink-500 to-coral-500 rounded-full opacity-90 blur-xl group-hover:opacity-100 transition-opacity duration-300" />
                <Button className="relative w-full bg-gradient-to-r from-coral-400 to-pink-500 hover:from-coral-300 hover:to-pink-400 text-white rounded-full text-lg px-8 py-6 border-2 border-white/40 backdrop-blur-sm overflow-hidden transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-coral-500/50"
                  style={{
                    boxShadow: '0 0 60px rgba(255, 107, 157, 0.5), 0 8px 32px rgba(255, 107, 157, 0.6), 0 4px 16px rgba(255, 138, 80, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                  }}>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute inset-0 animate-shimmer" style={{
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.4) 50%, transparent 100%)',
                      backgroundSize: '200% 100%'
                    }} />
                  </div>
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    get started free
                  </span>
                </Button>
              </div>
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
});
