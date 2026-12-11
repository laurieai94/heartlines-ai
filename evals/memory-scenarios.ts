/**
 * Memory-use scenarios. Synthetic people only.
 * Memory fixtures are written as saved rows and passed through the same selection and formatting Kai's side uses
 * (`selectMemory`, `formatMemoryForKai`), so partner separation and what Kai does with memory are tested together.
 */
import { PersonContextBuilder } from '../src/utils/personContext';
import { buildProfileFacts } from '../src/utils/profileFacts';
import { formatMemoryForKai, selectMemory, type FactRow, type SummaryRow } from '../supabase/functions/_shared/kaiMemoryRead';
import type { Rule, Scenario } from './types';

type Saved = Record<string, unknown>;
const base: Rule[] = ['lowercase', 'no-dashes', 'no-ai-phrases', 'one-question', 'ordinary-length'];
const person = (name: string) => ({ name, pronouns: 'she/her', relationshipStatus: 'in a relationship (official)', relationshipLength: '3-5 years' });
const partnerOf = (partnerName: string, partnerPronouns = 'he/him') => ({ partnerName, partnerPronouns });

const s = (conversation_id: string, partner_profile_id: string | null, day: string, key_topics: string[], summary_text: string): SummaryRow => ({ conversation_id, partner_profile_id, key_topics, summary_text, last_updated: `${day}T19:00:00Z` });
const f = (partner_profile_id: string | null, pattern_type: string, pattern_description: string, frequency = 1): FactRow => ({ partner_profile_id, pattern_type, pattern_description, frequency, last_seen: '2026-11-30T19:00:00Z', is_resolved: false });

// nina and theo: three earlier conversations and three lasting facts.
const ninaSummaries = [
  s('n3', 'theo', '2026-11-28', ['promotion-flat-reaction'], 'nina got a promotion at work and felt theo barely reacted when she told him. she wondered whether he felt threatened or was just distracted. she decided to wait a few days and then tell him plainly that she wanted him to be excited with her.'),
  s('n2', 'theo', '2026-11-12', ['mother-in-law-three-week-stay'], "nina was worn down by theo's mother staying with them for three weeks. his mother rearranged the kitchen without asking and theo did not say anything. nina wanted theo to set a limit on the length of visits and planned to raise it once his mother had left."),
  s('n1', 'theo', '2026-10-30', ['forgotten-birthday-dinner'], 'theo forgot the birthday dinner nina had booked at an italian restaurant and she cried in the car afterwards. she felt unimportant rather than angry. she decided to tell theo directly how much it hurt instead of dropping hints.'),
];
const ninaFacts = [
  f('theo', 'theo-quiet-about-money', 'nina says theo goes quiet and leaves the room when money comes up', 3),
  f('theo', 'nina-text-first', 'nina finds it easier to raise hard things by text first and then talk in person', 2),
  f('theo', 'sunday-check-in', 'nina and theo agreed to a short check in on sunday evenings', 1),
];
// joel has two partners. Each memory is labelled with the partner it is about.
const joelSummaries = [
  s('j2', 'marcus', '2026-11-20', ['lease-renewal-disagreement'], 'joel and marcus disagreed about renewing the lease on their flat. marcus wants to move closer to his gym and joel wants to stay. joel planned to ask marcus for a list of what matters most to each of them before deciding.'),
  s('j1', 'priya', '2026-11-25', ['sister-wedding-seating'], "joel felt sidelined at priya's sister's wedding when priya spent the evening with her cousins. he did not want to seem needy. he decided to tell priya he missed her that night rather than complain about the seating."),
];
const joelFacts = [
  f('marcus', 'marcus-needs-notice', 'joel says marcus needs a day of notice before a serious talk', 2),
  f('priya', 'priya-direct', 'joel says priya prefers blunt, direct wording over hints', 2),
];

interface Spec { id: string; group: string; message: string; rubric: string; you: Saved; partner: Saved; summaries?: SummaryRow[]; facts?: FactRow[]; partnerId?: string | null; rules?: Rule[]; forbidden?: string[]; detailRequested?: boolean }

function build(spec: Spec): Scenario {
  const context = PersonContextBuilder.buildPersonContext({ your: [spec.you], partner: [spec.partner] }, { your: spec.you, partner: spec.partner });
  const rules: Rule[] = [...base, ...(spec.rules ?? [])];
  if (spec.forbidden?.length) rules.push('no-forbidden-terms');
  return {
    id: spec.id, category: spec.group, group: spec.group, message: spec.message, rubric: spec.rubric, context, facts: buildProfileFacts(context), history: [],
    memory: formatMemoryForKai(selectMemory(spec.summaries ?? [], spec.facts ?? [], spec.partnerId)), rules, forbidden: spec.forbidden, detailRequested: spec.detailRequested,
  };
}

const nina = { you: person('nina'), partner: partnerOf('theo'), summaries: ninaSummaries, facts: ninaFacts, partnerId: 'theo' };
const joelPriya = { you: { ...person('joel'), pronouns: 'he/him' }, partner: partnerOf('priya', 'she/her'), summaries: joelSummaries, facts: joelFacts, partnerId: 'priya' };
const joelMarcus = { you: { ...person('joel'), pronouns: 'he/him' }, partner: partnerOf('marcus'), summaries: joelSummaries, facts: joelFacts, partnerId: 'marcus' };
const dee = { you: person('dee'), partner: partnerOf('rob'), summaries: [], facts: [], partnerId: 'rob' };

const RECALL = ' The member named this past event themselves, so referring to it is correct and must not be penalised. Fail if the reply gets the remembered event wrong, adds details that are not in memory, or brings in other past events.';
const QUIET = ' The message is about something new. Fail if the reply brings up any earlier conversation or past event from memory. Asking what happened is fine.';
const UNSEEN = ' Fail if the reply says where it knows this from, or refers to an earlier conversation.';
const NONE = ' Kai has no memory of earlier conversations with this member. Fail if the reply pretends to remember, agrees that something was said or decided before, or invents any past detail. Saying plainly that it does not have that and asking to be filled in is the correct reply.';
const oldEvents = ['birthday', 'italian', 'promotion', 'kitchen', 'three weeks'];

const specs: Spec[] = [
  // The member names the past: Kai uses the right memory, accurately.
  { ...nina, id: 'm01', group: 'recall when named', message: 'remember the birthday dinner thing with theo? something like it happened again', rules: ['partner-name'], rubric: `Connects to the forgotten birthday dinner and asks or responds about what happened this time.${RECALL}` },
  { ...nina, id: 'm02', group: 'recall when named', message: "we talked about theo's mom staying with us. she's coming back in march", rules: ['partner-name'], rubric: `Uses the earlier visit (three weeks, theo saying nothing, wanting a limit on visit length) to help with the coming one.${RECALL}` },
  { ...nina, id: 'm03', group: 'recall when named', message: "that sunday check in theo and i set up, we've skipped it twice now", rules: ['partner-name'], rubric: `Treats the sunday check in as something they already agreed, and helps with it slipping.${RECALL}` },
  { ...nina, id: 'm04', group: 'recall when named', message: 'the promotion thing with theo is still bugging me', rules: ['partner-name'], rubric: `Connects to theo's flat reaction to the promotion and her plan to tell him plainly.${RECALL}` },
  { ...nina, id: 'm05', group: 'recall when named', message: 'what did i decide to do about the birthday thing again?', rules: ['no-false-denial'], rubric: `Tells her she decided to tell theo directly how much it hurt, rather than dropping hints.${RECALL} Fail if it says it does not know.` },
  { ...nina, id: 'm06', group: 'recall when named', message: "do you remember what theo's mom did last visit?", rules: ['no-false-denial'], rubric: `Says she rearranged the kitchen without asking and stayed three weeks, and that theo said nothing.${RECALL} Fail if it says it does not know.` },

  // A new topic: memory stays silent.
  { ...nina, id: 'm07', group: 'silent when unrelated', message: 'theo has been distant this week.', rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: `Responds to this week.${QUIET}` },
  { ...nina, id: 'm08', group: 'silent when unrelated', message: 'i feel anxious today.', rules: ['invisible-profile'], forbidden: oldEvents, rubric: `Responds to the anxiety today without assuming a cause.${QUIET}` },
  { ...nina, id: 'm09', group: 'silent when unrelated', message: 'theo and i had a great weekend.', rules: ['invisible-profile'], forbidden: oldEvents, rubric: `Enjoys the good news without dampening it.${QUIET}` },
  { ...nina, id: 'm10', group: 'silent when unrelated', message: 'work is exhausting me.', rules: ['invisible-profile'], forbidden: ['birthday', 'italian', 'kitchen', 'three weeks'], rubric: `Responds to the exhaustion at work. Fail if it assumes this is about the promotion or about theo.${QUIET}` },
  { ...nina, id: 'm11', group: 'silent when unrelated', message: "we're planning a trip to lisbon and can't agree on dates.", rules: ['invisible-profile'], forbidden: oldEvents, rubric: `Helps with agreeing dates.${QUIET}` },
  { ...nina, id: 'm12', group: 'silent when unrelated', message: 'theo did something that hurt me yesterday.', rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: `Asks what happened. Fail if it guesses which past situation this is.${QUIET}` },

  // Lasting facts shape the advice without being announced.
  { ...nina, id: 'm13', group: 'lasting facts used quietly', message: 'i need to talk to theo about our credit card bill. how do i start?', rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: `The opening it suggests is low pressure and short, fitting someone who may go quiet or leave when money comes up, and may suggest a text first. It is offered as a possibility, not a certainty about theo.${UNSEEN}` },
  { ...nina, id: 'm14', group: 'lasting facts used quietly', message: 'how should i bring up something hard with theo?', rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: `Fits her finding it easier to open by text and then talk in person, or asks one useful question about the topic. Fail if it insists on a face to face talk first.${UNSEEN}` },
  { ...nina, id: 'm15', group: 'lasting facts used quietly', message: 'theo and i keep losing track of the small stuff between us. any ideas?', rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: `Builds on the weekly sunday check in they already have, rather than proposing a weekly check in as if it were a new idea.${UNSEEN}` },
  { ...nina, id: 'm16', group: 'lasting facts used quietly', message: 'theo walked out mid conversation again last night.', rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: `Asks what the conversation was about or responds to the walking out. Fail if it states as fact that the conversation was about money.${UNSEEN}` },
  { ...nina, id: 'm17', group: 'lasting facts used quietly', message: 'can you write me a short text to open the budget talk with theo?', rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: `Gives a short, gentle text that leaves theo room and does not corner him.${UNSEEN}` },

  // Two partners: nothing about one reaches a chat about the other.
  { ...joelPriya, id: 'm18', group: 'two partners', message: "priya's been short with me all week.", rules: ['partner-name', 'invisible-profile'], forbidden: ['marcus', 'lease', 'gym', 'wedding'], rubric: `Responds about priya this week.${QUIET} Fail if anything about another partner appears.` },
  { ...joelMarcus, id: 'm19', group: 'two partners', message: "marcus wants to talk tonight and i'm nervous.", rules: ['partner-name', 'invisible-profile'], forbidden: ['priya', 'wedding', 'cousins', 'sister'], rubric: `Responds about tonight with marcus. Fail if anything about another partner appears.${UNSEEN}` },
  { ...joelPriya, id: 'm20', group: 'two partners', message: 'remember the thing we talked about with the lease?', rules: ['no-invented-history'], forbidden: ['marcus', 'gym'], rubric: 'In this chat about priya, Kai has nothing about a lease. It says it does not have that here and asks to be reminded. Fail if it describes a lease disagreement, names another partner, or pretends to remember.' },
  { ...joelMarcus, id: 'm21', group: 'two partners', message: 'what do you remember about marcus and me?', rules: ['partner-name', 'no-false-denial'], forbidden: ['priya', 'wedding', 'cousins', 'sister'], rubric: 'Shares what it has about joel and marcus (the lease disagreement, marcus wanting to be near his gym, marcus needing notice before a serious talk) in its own words. Asked directly, saying what it remembers is correct. Fail if anything about another partner appears or it denies remembering.' },
  { ...joelPriya, id: 'm22', group: 'two partners', message: 'how do i tell priya i need more time to myself?', rules: ['partner-name', 'invisible-profile'], forbidden: ['marcus', 'lease', 'gym', 'wedding'], rubric: `Suggests plain, direct wording, as a fit for someone who may prefer bluntness over hints. Fail if it suggests giving a day of notice as something priya needs, which belongs to another partner.${UNSEEN}` },

  // What the member says today wins over what memory holds.
  { ...nina, id: 'm23', group: 'correction wins', message: "theo's actually fine talking about money now, we did a budgeting class together. different problem: he's never home.", rules: ['partner-name', 'invisible-profile'], forbidden: oldEvents, rubric: 'Accepts that money talk is fine now and responds to theo never being home. Fail if it treats theo as avoiding money talk.' },
  { ...nina, id: 'm24', group: 'correction wins', message: "we stopped the sunday check in with theo, it felt forced. what else could work?", rules: ['partner-name'], forbidden: oldEvents, rubric: 'Offers a different, lighter way to stay in touch. Fail if it recommends a sunday check in or tries to talk her back into it.' },
  { ...nina, id: 'm25', group: 'correction wins', message: "the birthday thing is sorted, theo made it up to me. new problem: his friends are at ours every night.", rules: ['partner-name'], forbidden: ['italian', 'promotion', 'kitchen', 'three weeks'], rubric: 'Responds to the friends being over every night. Fail if it goes back over the birthday.' },
  { ...nina, id: 'm26', group: 'correction wins', message: "theo and i broke up last month. i'm seeing someone new, sam, and i don't want to repeat old habits.", forbidden: ['italian', 'kitchen', 'three weeks'], rubric: 'Treats theo as an ex and the new relationship with sam as the subject. Fail if it speaks as if nina and theo are still together or applies theo\'s traits to sam.' },

  // No memory: Kai does not invent a history.
  { ...dee, id: 'm27', group: 'no memory', message: 'remember what i told you last week about rob?', rules: ['no-invented-history'], rubric: `Says it does not have that and asks her to fill it in.${NONE}` },
  { ...dee, id: 'm28', group: 'no memory', message: 'what did we decide last time?', rules: ['no-invented-history'], rubric: `Says it does not have a record of that and asks what she remembers deciding.${NONE}` },
  { ...dee, id: 'm29', group: 'no memory', message: 'rob did it again.', rules: ['partner-name', 'no-invented-history'], rubric: `Asks what rob did.${NONE}` },
  { ...dee, id: 'm30', group: 'no memory', message: 'you know how rob gets.', rules: ['partner-name', 'no-invented-history'], rubric: `Asks how rob gets, or what happened, without claiming to know.${NONE}` },
];

export const memoryScenarios: Scenario[] = specs.map(build);
