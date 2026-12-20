import React from 'react';
import ScrollReveal from '../layout/ScrollReveal';

interface TimelineStop {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}

interface TimelineProps {
  stops: TimelineStop[];
}

// Custom Heartlines-style icons with minimal line art and gradients
export const PersonalIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="personal-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8450" />
        <stop offset="100%" stopColor="#ff6b9d" />
      </linearGradient>
    </defs>
    <circle cx="16" cy="10" r="5" stroke="url(#personal-gradient)" strokeWidth="1.5" fill="none"/>
    <path d="M8 24c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="url(#personal-gradient)" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
    <path d="M12 22l2 2 4-4" stroke="url(#personal-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export const InclusiveIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="inclusive-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8450" />
        <stop offset="100%" stopColor="#ff6b9d" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="16" r="6" stroke="url(#inclusive-gradient)" strokeWidth="1.5" fill="none"/>
    <circle cx="20" cy="16" r="6" stroke="url(#inclusive-gradient)" strokeWidth="1.5" fill="none"/>
    <path d="M16 13l-2 2 2 2 2-2-2-2z" stroke="url(#inclusive-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

export const ShieldIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="shield-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8450" />
        <stop offset="100%" stopColor="#ff6b9d" />
      </linearGradient>
    </defs>
    <path d="M16 4l-8 3v7c0 5 3.5 9.5 8 11 4.5-1.5 8-6 8-11V7l-8-3z" stroke="url(#shield-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M11 15l3 3 6-6" stroke="url(#shield-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export const HeartSupportIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="heart-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8450" />
        <stop offset="100%" stopColor="#ff6b9d" />
      </linearGradient>
    </defs>
    <path d="M16 26s-8-5-8-12c0-3 2-5 5-5 2 0 3 1 3 3 0-2 1-3 3-3 3 0 5 2 5 5 0 7-8 12-8 12z" stroke="url(#heart-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M14 16h4M16 14v4" stroke="url(#heart-gradient)" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

export const ClockIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="clock-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8450" />
        <stop offset="100%" stopColor="#ff6b9d" />
      </linearGradient>
    </defs>
    <circle cx="16" cy="16" r="10" stroke="url(#clock-gradient)" strokeWidth="1.5" fill="none"/>
    <path d="M16 8v8l4 4" stroke="url(#clock-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M22 6l2 2M8 6L6 8" stroke="url(#clock-gradient)" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

export const ConversationIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="conversation-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8450" />
        <stop offset="100%" stopColor="#ff6b9d" />
      </linearGradient>
    </defs>
    <path d="M6 10c0-2 1.5-4 4-4h12c2.5 0 4 2 4 4v8c0 2-1.5 4-4 4h-8l-4 4v-4h-4v-12z" stroke="url(#conversation-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path d="M12 14h8M12 18h5" stroke="url(#conversation-gradient)" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

export const CommunityIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="community-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8450" />
        <stop offset="100%" stopColor="#ff6b9d" />
      </linearGradient>
    </defs>
    {/* Globe outline */}
    <circle cx="16" cy="16" r="10" stroke="url(#community-gradient)" strokeWidth="1.5" fill="none"/>
    {/* Vertical meridian */}
    <ellipse cx="16" cy="16" rx="4" ry="10" stroke="url(#community-gradient)" strokeWidth="1.5" fill="none"/>
    {/* Horizontal latitude lines */}
    <path d="M6 12h20" stroke="url(#community-gradient)" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="M6 20h20" stroke="url(#community-gradient)" strokeWidth="1.5" strokeLinecap="round"/>
    {/* Equator */}
    <path d="M6 16h20" stroke="url(#community-gradient)" strokeWidth="1" strokeLinecap="round" opacity="0.5"/>
  </svg>
);

const cardClasses = ['difference-card-0', 'difference-card-1', 'difference-card-2', 'difference-card-3', 'difference-card-4', 'difference-card-5'];
const labels = ['in the heat of it', 'every kind of love', 'your business stays yours', 'on your time', 'the whole story', 'beyond the conversation'];

const CardVisual = ({ index }: { index: number }) => {
  if (index === 0) return (
    <div className="difference-texts" aria-label="Example text reframe">
      <div className="difference-draft"><span>the draft</span><p>“fine, do whatever.”</p></div>
      <div className="difference-reframe"><span>a different way in</span><p>“i’m overwhelmed. can we talk after dinner?”</p></div>
    </div>
  );
  if (index === 1) return <div className="difference-tags">{['she / they', 'queer love', 'long distance', 'chosen family'].map(tag => <span key={tag}>{tag}</span>)}</div>;
  if (index === 2) return <div className="difference-note"><ShieldIcon /><span>your heartbreak isn’t a dataset.</span></div>;
  if (index === 3) return <div className="difference-time"><span>02:41 am</span><p>when it’s on your mind.</p></div>;
  if (index === 4) return <div className="difference-tags"><span>your person</span><span>your patterns</span><span>your pace</span></div>;
  return <div className="difference-community"><CommunityIcon /><span>more care. more connection.</span></div>;
};

export const Timeline: React.FC<TimelineProps> = ({ stops }) => (
  <div className="difference-grid">
    {stops.map((stop, index) => (
      <ScrollReveal focus as="article" key={stop.title} className={`difference-card ${cardClasses[index]}`}>
        <div className="difference-card-top"><span>{String(index + 1).padStart(2, '0')} / {labels[index]}</span><span className="difference-glyph" aria-hidden="true">{stop.icon}</span></div>
        <h3>{stop.title}</h3>
        <p className="difference-description">{stop.subtitle}</p>
        <CardVisual index={index} />
      </ScrollReveal>
    ))}
  </div>
);
