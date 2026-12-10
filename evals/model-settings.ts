/** Evaluation-only settings. Never imported by application or edge-function code. */
export function evaluationSettings(model: string, grader = false) {
  if (model === 'claude-sonnet-5-5') {
    return {
      request: { thinking: { type: 'between_tools' }, output_config: {
        effort: grader ? 'medium' : 'low',
        ...(grader ? { format: { type: 'json_schema', schema: {
          type: 'object', properties: { passed: { type: 'boolean' }, reason: { type: 'string' } },
          required: ['passed', 'reason'], additionalProperties: false,
        } } } : {}),
      } },
      inputPrice: 2 / 1e6,
      outputPrice: 10 / 1e6,
      cacheReadPrice: .1 / 1e6,
    };
  }
  if (model !== 'claude-sonnet-4-5') throw new Error('unsupported evaluation model: add verified request settings and prices first');
  return { request: { temperature: grader ? 0 : .75 }, inputPrice: 3 / 1e6, outputPrice: 15 / 1e6, cacheReadPrice: .3 / 1e6 };
}