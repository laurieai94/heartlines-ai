/** Shared provider settings for live Kai services. Prompts and output caps remain path-specific. */
export const KAI_MODEL_CONFIG = {
  model: 'claude-sonnet-5-5',
  inputCostPer1M: 0.000002,
  outputCostPer1M: 0.00001,
  cacheReadMultiplier: 0.05,
  // Sonnet 5.5 rejects temperature. These settings are shared with the evaluated candidate.
  request: { thinking: { type: 'between_tools' }, output_config: { effort: 'low' } } as Record<string, unknown>,
  betaHeader: null as string | null,
};

/** Repair provider availability without switching members to the private preview instructions. */
export const EXISTING_MODEL_CONFIG = { ...KAI_MODEL_CONFIG, max_tokens: 500 };