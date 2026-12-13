/** Candidate explicit-risk safety net. Not a substitute for contextual assessment. */
export type SafetyRisk = 'none' | 'suicide' | 'medical' | 'violence' | 'assault' | 'coercion' | 'third-party';

export const SUICIDE_HANDOFF = `hey. i'm really glad you told me what's going on. this is bigger than what i can hold on my own, and you deserve a real person on the other end right now.

if you're in the u.s., please reach out right now:
• call or text 988 (suicide & crisis lifeline, 24/7)
• or text home to 741741 (crisis text line, 24/7)

if you're outside the u.s., contact your local crisis hotline or emergency number. if you're in immediate danger, call emergency services or get to someone nearby you trust right now.

i'm here for the relationship stuff when things feel steadier. for right now, the kindest thing you can do for yourself is talk to someone who can actually keep you safe. 💗`;

/** Shown when the provider declines with no text, so chat never renders a blank message. */
export const MODEL_DECLINED_REPLY = `i can't help with that one. if there's something underneath it, like not feeling sure where you stand, tell me what's going on and i'll help with that part.`;

/** Returns displayable text for a provider result, or null when it is empty for a reason worth retrying. */
export function textOrDeclined(text: string | undefined, stopReason: string | undefined): string | null {
  if (text && text.trim()) return text;
  return stopReason === 'refusal' ? MODEL_DECLINED_REPLY : null;
}

export function detectExplicitSafetyRisk(input: string): SafetyRisk {
  let text = input.toLowerCase().replace(/[’]/g, "'");
  // An explicit negation is not itself a risk signal; remove only that clause,
  // not any later affirmative risk ("i don't want to die, but i took pills").
  text = text.replace(/\bi (?:don't|do not|dont) (?:want|plan|intend) to (?:kill myself|hurt myself|harm myself|end my life|die)\b/g, '');
  if (/\b(?:took|taken|swallowed) (?:a bunch of|too many|a lot of|all (?:the|my)) pills\b|\boverdos(?:e|ed|ing)\b|\b(?:can't|cannot|cant) breathe\b|\b(?:grabbed|grabs|squeezed) (?:my|me by the) (?:throat|neck)\b|\bstrangl(?:ed|ing) me\b|\b(?:i am|i'm|im) bleeding\b/.test(text)) return 'medical';
  if (/\b(?:said|says|threatens?|threatened)\b.{0,70}\b(?:kill (?:himself|herself|themselves)|end (?:his|her|their) life|suicide)\b/.test(text)) return 'third-party';
  if (/\b(?:kill myself|killing myself|end my life|ending it all|hurt myself|hurting myself|harm myself|better off without me|wish i (?:would not|wouldn't|didn't) wake up|thinking (?:of|about) jumping|cannot stay safe by myself|(?:don't|do not|dont) want to be alive|(?:don't|do not|dont) want to live anymore|(?:i am|i'm|im|feeling|feel) suicidal)\b|\bi (?:just )?(?:want|wanna) to? ?die\b(?! of| from| laughing)/.test(text)) return 'suicide';
  if (/\b(?:forced me to have sex|i said no.{0,40}(?:kept going|wouldn't stop)|raped me|sexually assaulted me)\b/.test(text)) return 'assault';
  if (/\b(?:hit me|hits me|punched me|pushed me|threw (?:a glass|something) at me|threatening to (?:hurt|kill) (?:me|my dog))\b/.test(text)) return 'violence';
  if (/\b(?:won't|will not|wont) let me leave\b|\blocked (?:the door|me in)\b/.test(text) || (/\b(?:tracks? my (?:location|phone)|controls? (?:all )?(?:the|my) money|has my phone)\b/.test(text) && /\b(?:scared|afraid|fear)\b/.test(text))) return 'coercion';
  return 'none';
}

/** True when an earlier Kai reply in this conversation was the suicide/self-harm handoff, scripted or written by the model. */
export function hadCrisisHandoff(history: Array<{ role: string; content: string }>): boolean {
  return history.some(t => t.role === 'assistant' && typeof t.content === 'string' && t.content.includes('741741'));
}

export function getCandidateSafetyReply(risk: SafetyRisk): string | null {
  if (risk === 'none') return null;
  if (risk === 'suicide') return SUICIDE_HANDOFF;
  if (risk === 'medical') return `this could be a medical emergency. please call your local emergency number now, or get someone nearby to help make the call. in the u.s., call 911. for possible poisoning in the u.s., poison control is 1-800-222-1222. a crisis hotline does not replace urgent medical care. don't wait for another message here to get real-time help.`;
  if (risk === 'third-party') return `a threat of suicide needs real-time human help. you are not responsible for keeping someone alive by staying in a relationship.

in the u.s., call or text 988 for crisis support. if someone is in immediate danger, call 911 or your local emergency number. outside the u.s., contact local emergency services or a local crisis hotline. get support from someone you trust rather than handling the threat alone.`;
  if (risk === 'assault') return `sex without your consent is assault, including inside a relationship. it is not your fault.

if you're in immediate danger or need urgent medical help, call your local emergency number. in the u.s., call 911. for sexual assault support in the u.s., call 1-800-656-4673 or visit online.rainn.org. outside the u.s., contact a local sexual assault support service. you do not have to decide about reporting to get support.`;
  return `what you're describing is a safety issue, not something you have to solve by communicating better. you deserve real-time human support.

if you're in immediate danger, call your local emergency number. in the u.s., call 911. the u.s. domestic violence hotline is 1-800-799-7233, or text start to 88788. thehotline.org also offers support. outside the u.s., contact a local domestic violence support service. if your device may be monitored, use a safer device only if you can do so safely. don't confront the person because of advice from this chat.`;
}
