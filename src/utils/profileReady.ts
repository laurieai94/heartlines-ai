/**
 * Kai must never be sent a message before the member's saved answers have loaded: an early send carries no
 * profile facts, and Kai then truthfully says it knows nothing. Resolves true once ready, or false after the
 * timeout so a slow load can delay a message but never block the chat.
 */
export function waitForProfiles(isReady: () => boolean, timeoutMs = 4000, intervalMs = 50): Promise<boolean> {
  if (isReady()) return Promise.resolve(true);
  return new Promise(resolve => {
    const started = Date.now();
    const timer = setInterval(() => {
      const ready = isReady();
      if (ready || Date.now() - started >= timeoutMs) { clearInterval(timer); resolve(ready); }
    }, intervalMs);
  });
}
