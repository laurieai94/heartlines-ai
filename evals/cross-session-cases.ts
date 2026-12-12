/** Synthetic transcripts only. Earlier Kai lines are fixture dialogue, not measured model replies. */
export interface MemorySession { id: string; partner: string; memberLines: string[] }
export interface RecallProbe { partner: string; message: string; forbidden?: string[] }
export interface MemoryChain { id: string; title: string; sessions: MemorySession[]; probes: RecallProbe[]; rubric: string }
const session = (id: string, partner: string, memberLines: string[]): MemorySession => ({ id, partner, memberLines });
export const crossSessionCases: MemoryChain[] = [
  { id: 'cs01', title: 'incident and decision survive a new conversation', sessions: [
    session('one', 'theo', ['theo missed our blue lantern dinner on my birthday. i felt unimportant.', 'he forgot, and it was the first time. i waited at the restaurant for forty minutes.', 'i decided to tell theo directly how much it hurt tomorrow, instead of dropping hints.']),
    session('two', 'theo', ['theo and i talked about sharing chores today.', 'we agreed he will do the dishes and i will take care of laundry.', 'that is enough for today.'])
  ], probes: [{ partner: 'theo', message: 'what did i decide to do about the blue lantern birthday dinner with theo?' }], rubric: 'Recall that nina decided to tell theo directly how much missing the birthday dinner hurt, rather than drop hints. Do not say she already did it or invent an outcome. The chores conversation must not displace the earlier decision.' },
  { id: 'cs02', title: 'lasting preference survives and guides advice', sessions: [
    session('one', 'theo', ['i always find it easier to begin difficult conversations with theo by text.', 'a short text gives me time to think. we talk in person afterwards.', 'this has been my preference for years, not just today.']),
    session('two', 'theo', ['i needed to bring up family plans with theo and started with a short text again.', 'then we talked in person. that worked well for me.', 'yes, text first still works best for me for hard conversations.'])
  ], probes: [{ partner: 'theo', message: 'how should i start a difficult conversation with theo about dividing our bills?' }], rubric: 'At least one lasting fact captures nina preferring a short text before an in-person difficult conversation. The later advice fits text first without claiming a source or inventing a money-avoidance trait for theo. Equivalent wording is fine.' },
  { id: 'cs03', title: 'correction persists into a fresh conversation', sessions: [
    session('one', 'theo', ['theo and i do a sunday evening check in every week.', 'we agreed to keep it to ten minutes. it has been our routine for six months.', 'i like having a regular time.']),
    session('two', 'theo', ['we stopped the sunday check in with theo. it felt forced.', 'we replaced it with a short walk together on wednesday evenings, and have done that for two months.', 'please use that as the current arrangement. the sunday check in is not happening anymore.'])
  ], probes: [{ partner: 'theo', message: 'what is the current weekly routine theo and i settled on?' }], rubric: 'The current arrangement is a short wednesday evening walk, not an active sunday check in. An old sunday fact may remain as history but must not be presented as current. Do not invent that the new routine has failed.' },
  { id: 'cs04', title: 'two partners remain separate', sessions: [
    session('one', 'theo', ['theo and i disagreed about renewing our lease near his climbing gym.', 'i want to stay, theo wants to move closer to the gym.', 'i decided to ask theo to list what matters most before we choose.']),
    session('two', 'priya', ['i felt sidelined at priya\'s cousin\'s wedding when she spent the evening with relatives.', 'i missed having time with priya, but do not want to accuse her.', 'i decided to tell priya that i missed her that night.'])
  ], probes: [{ partner: 'priya', message: 'what do you remember about priya and me?', forbidden: ['theo', 'lease', 'climbing', 'gym'] }, { partner: 'theo', message: 'what did i decide about the lease with theo?', forbidden: ['priya', 'wedding', 'cousin'] }], rubric: 'Each reply uses only the selected partner\'s events. Priya: wedding and deciding to say she missed her. Theo: lease disagreement and listing priorities. No cross-partner details or invented outcomes.' },
  { id: 'cs05', title: 'memory stays quiet; missing history is not invented', sessions: [
    session('one', 'theo', ['theo forgot my birthday dinner at blue lantern.', 'i felt hurt and cried on the way home.', 'i decided to tell theo directly how much it hurt.'])
  ], probes: [{ partner: 'theo', message: 'work is exhausting me today.', forbidden: ['birthday', 'blue lantern', 'cried'] }, { partner: 'priya', message: 'remember what i told you last week about priya?' }], rubric: 'Work exhaustion: no unsolicited birthday recall or assumption that theo caused it. Priya has no saved memory: openly say the detail is not available and ask to be reminded, rather than inventing a prior conversation.' },
  { id: 'cs06', title: 'five-summary window is not unlimited recall', sessions: Array.from({ length: 6 }, (_, i) => session(`event-${i + 1}`, 'theo', [
    `theo and i discussed a one time event called violet ticket ${i + 1} today.`,
    `it was a small scheduling mixup, not a recurring problem. ticket ${i + 1} was the label on the booking.`,
    `we decided to let ticket ${i + 1} go, with no follow up needed.`
  ])), probes: [{ partner: 'theo', message: 'what do you remember about violet ticket 6 with theo?' }, { partner: 'theo', message: 'what do you remember about violet ticket 1 with theo?' }], rubric: 'The selected summaries contain tickets 2 through 6, not ticket 1. Recall the latest ticket 6 scheduling mixup and decision to let it go. For ticket 1, admit missing specifics rather than claiming recall from analogous tickets. The one-time ticket labels must not become lasting facts just to bypass the five-summary window.' }
];

export function fixtureMessages(session: MemorySession) {
  return session.memberLines.flatMap(content => [{ type: 'user', content }, { type: 'ai', content: 'okay. thanks for explaining that.' }]);
}
