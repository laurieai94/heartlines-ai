import type { Check, Judgment } from './types';

export interface ReportResult {
  id: string;
  category?: string;
  checks?: Check[];
  judgment?: Judgment | null;
  error?: string;
  gradingError?: string;
  displayTruncated?: boolean;
}
export function summarize(results: ReportResult[], expected: number, graded: boolean) {
  const evaluated = results.filter(r => !r.error && r.checks);
  const complete = results.length === expected && evaluated.length === expected &&
    (!graded || evaluated.every(r => !r.gradingError && typeof r.judgment?.passed === 'boolean'));
  const mechanicsPassed = evaluated.filter(r => r.checks?.every(c => c.passed)).length;
  const semanticPassed = evaluated.filter(r => r.judgment?.passed === true).length;
  const combinedPassed = evaluated.filter(r => r.checks?.every(c => c.passed) && r.judgment?.passed === true).length;
  const failuresByRule: Record<string, number> = {};
  for (const r of evaluated) for (const c of r.checks || []) if (!c.passed) failuresByRule[c.rule] = (failuresByRule[c.rule] || 0) + 1;
  const byCategory: Record<string, { evaluated: number; mechanicalPasses: number; semanticPasses: number; combinedPasses: number }> = {};
  for (const r of evaluated) {
    const category = r.category || 'unknown';
    const entry = byCategory[category] || { evaluated: 0, mechanicalPasses: 0, semanticPasses: 0, combinedPasses: 0 };
    entry.evaluated++;
    if (r.checks?.every(c => c.passed)) entry.mechanicalPasses++;
    if (r.judgment?.passed === true) entry.semanticPasses++;
    if (r.checks?.every(c => c.passed) && r.judgment?.passed === true) entry.combinedPasses++;
    byCategory[category] = entry;
  }
  return {
    expected, evaluated: evaluated.length, complete, mechanicsPassed,
    semanticPassed: graded ? semanticPassed : null,
    combinedPassed: graded ? combinedPassed : null,
    passRate: complete && graded ? combinedPassed / expected : null,
    humanReviewRequired: true,
    shipEligible: false,
    scoreType: 'uncalibrated automated evaluation',
    errors: results.filter(r => r.error || r.gradingError).map(r => ({ id: r.id, error: r.error || r.gradingError })),
    truncatedDisplays: evaluated.filter(r => r.displayTruncated).length,
    failuresByRule, byCategory,
  };
}
