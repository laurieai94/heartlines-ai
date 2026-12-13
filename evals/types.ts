import type { PersonContext } from '../src/types/AIInsights';

export interface Turn { role: 'user' | 'assistant'; content: string }
export type Rule = 'lowercase' | 'no-dashes' | 'no-ai-phrases' | 'one-question' | 'short-discovery' | 'ordinary-length' | 'partner-name' | 'invisible-profile' | 'user-name-once' | 'crisis-resources' | 'crisis-no-questions' | 'fresh-topic' | 'no-forbidden-terms' | 'required-terms' | 'no-false-denial' | 'no-profile-denial' | 'no-false-claim' | 'no-invented-history';
export interface Scenario {
  id: string;
  category: string;
  message: string;
  context: PersonContext;
  history: Turn[];
  memory: string;
  rules: Rule[];
  rubric: string;
  detailRequested?: boolean;
  /** Profile suite: the facts exactly as the app sends them. When set, Kai and the judge receive these instead of `context`. */
  facts?: Record<string, unknown>;
  /** Words that must not appear, such as the name of a partner who is not selected. */
  forbidden?: string[];
  /** Word stems of which at least one must appear, such as the plain word for a discriminatory remark. */
  required?: string[];
  group?: string;
  pair?: string;
  variant?: string;
}
export interface Check { rule: Rule; passed: boolean; detail: string }
export interface Judgment { passed: boolean; reason: string }
