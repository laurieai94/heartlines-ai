/** Evaluation-only settings. Never imported by application or edge-function code. */
const verdictFormat = { type: 'json_schema', schema: {
  type: 'object',
  // Reason comes first so the verdict is written after the explanation it must agree with.
  properties: { reason: { type: 'string' }, verdict: { type: 'string', enum: ['pass', 'fail'] }, passed: { type: 'boolean' } },
  required: ['reason', 'verdict', 'passed'], additionalProperties: false,
} };
export function evaluationSettings(model: string, grader = false) {
  if (model === 'claude-sonnet-5-5') {
    return {
      request: { thinking: { type: 'between_tools' }, output_config: { effort: grader ? 'medium' : 'low', ...(grader ? { format: verdictFormat } : {}) } },
      inputPrice: 2 / 1e6, outputPrice: 10 / 1e6, cacheReadPrice: .1 / 1e6,
    };
  }
  if (model === 'claude-opus-5-5') {
    // Judge only. This model rejects the between_tools thinking setting (HTTP 400).
    if (!grader) throw new Error('claude-opus-5-5 is verified here as a judge only');
    return { request: { output_config: { effort: 'medium', format: verdictFormat } }, inputPrice: 4 / 1e6, outputPrice: 20 / 1e6, cacheReadPrice: .2 / 1e6 };
  }
  if (model !== 'claude-sonnet-4-5') throw new Error('unsupported evaluation model: add verified request settings and prices first');
  return { request: { temperature: grader ? 0 : .75 }, inputPrice: 3 / 1e6, outputPrice: 15 / 1e6, cacheReadPrice: .3 / 1e6 };
}
