import type { PersonContext } from '../src/types/AIInsights';

export interface Turn { role: 'user' | 'assistant'; content: string }
export type Rule = 'lowercase' | 'no-dashes' | 'no-ai-phrases' | 'one-question' | 'short-discovery' | 'ordinary-length' | 'partner-name' | 'invisible-profile' | 'user-name-once' | 'crisis-resources' | 'crisis-no-questions' | 'fresh-topic';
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
}
export interface Check { rule: Rule; passed: boolean; detail: string }
export interface Judgment { passed: boolean; reason: string }
