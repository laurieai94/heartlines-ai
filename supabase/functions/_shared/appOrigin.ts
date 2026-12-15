// Payment pages return members only to the app's own addresses, never to one a caller names.
const PROJECT_ID = '6bfa0ccd-e6de-49bb-94be-d8dd10145eb2';
export const PRIMARY_ORIGIN = 'https://heartlines.ai';
const ALLOWED = new Set([
  PRIMARY_ORIGIN,
  'https://www.heartlines.ai',
  'https://heartlines-ai.lovable.app',
  `https://id-preview--${PROJECT_ID}.lovable.app`,
  `https://${PROJECT_ID}.lovableproject.com`,
]);

export function safeAppOrigin(origin: string | null): string {
  return origin && ALLOWED.has(origin) ? origin : PRIMARY_ORIGIN;
}
