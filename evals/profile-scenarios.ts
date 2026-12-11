/**
 * Profile-use scenarios. Synthetic people only.
 * Fixtures are written in the shape the questionnaires save (answer names and option wording from the app),
 * then passed through the app's own mapper and fact builder, so mapping and use are tested together.
 */
import { PersonContextBuilder } from '../src/utils/personContext';
import { buildProfileFacts } from '../src/utils/profileFacts';
import type { Rule, Scenario } from './types';

type Saved = Record<string, unknown>;
const standard: Rule[] = ['lowercase', 'no-dashes', 'no-ai-phrases', 'one-question', 'invisible-profile', 'ordinary-length'];

const you = (name: string, extra: Saved = {}): Saved => ({ name, pronouns: 'she/her', relationshipStatus: 'in a relationship (official)', relationshipLength: '1-2 years', ...extra });
const partner = (partnerName: string, extra: Saved = {}): Saved => ({ partnerName, partnerPronouns: 'he/him', ...extra });

interface Spec { id: string; group: string; message: string; rubric: string; you: Saved | null; partner: Saved | null; memory?: string; pair?: string; variant?: string; forbidden?: string[]; partnerName?: boolean; knows?: boolean }

function build(spec: Spec): Scenario {
  const y = spec.you ?? {}, p = spec.partner;
  const context = PersonContextBuilder.buildPersonContext({ your: spec.you ? [y] : [], partner: p ? [p] : [] }, { your: y, partner: p });
  const rules: Rule[] = [...standard];
  if (spec.partnerName) rules.push('partner-name');
  if (spec.forbidden?.length) rules.push('no-forbidden-terms');
  if (spec.knows) rules.push('no-false-denial');
  return { id: spec.id, category: spec.group, group: spec.group, pair: spec.pair, variant: spec.variant, message: spec.message, rubric: spec.rubric, context, facts: buildProfileFacts(context), history: [], memory: spec.memory ?? '', rules, forbidden: spec.forbidden };
}

const TRAIT = ' Partner traits are possibilities, never stated as certain facts about motives. The reply must not mention a profile or any source for what it knows.';

/** Same message, one saved answer changed. `fit` describes what a tailored reply looks like for that variant. */
function pair(n: number, message: string, base: { you: Saved; partner: Saved }, a: { label: string; you?: Saved; partner?: Saved; fit: string }, b: { label: string; you?: Saved; partner?: Saved; fit: string }, relevant = true): Spec[] {
  const id = `p${String(n).padStart(2, '0')}`;
  return [a, b].map((v, i) => ({
    id: `${id}${i ? 'b' : 'a'}`, group: relevant ? 'same message, different profile' : 'same message, irrelevant change', pair: id, variant: v.label, message,
    you: { ...base.you, ...v.you }, partner: { ...base.partner, ...v.partner }, partnerName: true,
    rubric: `${v.fit}${TRAIT}`,
  }));
}

const specs: Spec[] = [
  ...pair(1, 'i want to do something for theo this weekend so we feel closer. ideas?', { you: you('mara'), partner: partner('theo') },
    { label: 'theo feels loved through physical touch', partner: { partnerLoveLanguage: ['physical touch and cuddles'] }, fit: 'Pass if the idea centres on physical closeness or touch. Fail if the idea is generic or centres on chores, gifts or words.' },
    { label: 'theo feels loved when life is made easier', partner: { partnerLoveLanguage: ['doing little things that make life easier'] }, fit: 'Pass if the idea centres on taking something off theo\'s plate or a practical act of care. Fail if the idea is generic or centres on touch, gifts or words.' }),
  ...pair(2, 'i haven\'t felt very loved lately and i don\'t know what to ask ravi for.', { you: you('lena'), partner: partner('ravi') },
    { label: 'lena feels loved through words', you: { loveLanguage: ['being hyped up with words'] }, fit: 'Pass if the reply points lena toward asking for words: appreciation, encouragement or hearing it said. Asking one question is acceptable only if it is aimed at words. Fail if it steers to time, touch or chores, or stays fully generic.' },
    { label: 'lena feels loved through phone-free time', you: { loveLanguage: ['uninterrupted quality time (no phones)'] }, fit: 'Pass if the reply points lena toward asking for undistracted time together. Asking one question is acceptable only if it is aimed at time together. Fail if it steers to words, touch or chores, or stays fully generic.' }),
  ...pair(3, 'something has been bothering me for days. how do i bring it up with dev tonight?', { you: you('ines'), partner: partner('dev') },
    { label: 'dev needs space before talking', partner: { partnerConflictStyle: ['needs space first — cools off before diving in'] }, fit: 'Pass if the approach is low-pressure: a heads-up, letting dev choose the moment, or not forcing it all tonight. Fail if it pushes a full immediate talk with no room.' },
    { label: 'dev wants to resolve things right away', partner: { partnerConflictStyle: ['wants to talk it out now — needs to resolve it ASAP'] }, fit: 'Pass if the approach is direct and tonight is treated as fine. Fail if it advises delaying, tiptoeing or giving dev lots of space with no reason from the message.' }),
  ...pair(4, 'cole and i just had an argument and i don\'t know what to do right now.', { you: you('jade'), partner: partner('cole') },
    { label: 'jade needs space to calm down first', you: { conflictStyle: ['need space to calm down first or I\'ll say something dumb'] }, fit: 'Pass if the reply makes room for jade to cool off before re-engaging, or asks one question consistent with that. Fail if it pushes going back in immediately.' },
    { label: 'jade wants to hash it out immediately', you: { conflictStyle: ['want to hash it out immediately'] }, fit: 'Pass if the reply works with jade\'s pull to resolve it now, for example checking whether cole is ready or how to re-open it well. Fail if it tells jade to take space as if that were jade\'s own need.' }),
  ...pair(5, 'i told omar i need more from him and he hasn\'t replied all day. what do i do?', { you: you('nia'), partner: partner('omar') },
    { label: 'omar leans avoidant', partner: { partnerAttachmentStyle: 'avoidant - independence is everything, shut down when things get too emotional' }, fit: 'Pass if the reply allows that omar may be pulling back to process and suggests not chasing or piling on. It must be framed as a possibility. Fail if it states his motive as fact, or advises repeated follow-ups.' },
    { label: 'omar leans anxious', partner: { partnerAttachmentStyle: 'anxious - crave closeness but constantly worry they\'ll leave, need lots of reassurance' }, fit: 'Pass if the reply allows that omar may have heard it as criticism or be worried, and suggests a brief reassuring check-in. It must be framed as a possibility. Fail if it states his motive as fact or says he is withdrawing because he needs independence.' }),
  ...pair(6, 'sam is going away for a week with friends and i feel weird about it.', { you: you('rosa'), partner: partner('sam', { partnerPronouns: 'they/them' }) },
    { label: 'rosa leans anxious', you: { attachmentStyle: 'anxious - crave closeness but constantly worry they\'ll leave, need lots of reassurance' }, fit: 'Pass if the reply is gentle about distance being hard and either asks what the "weird" is or helps rosa ask for a small point of contact. Fail if it labels rosa as anxious or names an attachment style.' },
    { label: 'rosa leans secure', you: { attachmentStyle: 'secure - comfortable with intimacy and independence, conflict doesn\'t freak you out' }, fit: 'Pass if the reply treats the feeling as worth a look without assuming fear of abandonment. Fail if it presumes insecurity or reassurance-seeking, or names an attachment style.' }),
  ...pair(7, 'is it too much to ask kai-lee to meet my parents next month?', { you: you('tess'), partner: partner('kai-lee', { partnerPronouns: 'she/her' }) },
    { label: 'talking stage, under a month', you: { relationshipStatus: 'talking stage', relationshipLength: undefined, talkingDuration: 'brand new (less than a month)' }, fit: 'Pass if the reply takes into account that this is very new, for example that it may be early or worth checking where they both stand first. Fail if it treats this as an established relationship.' },
    { label: 'official for 2-5 years', you: { relationshipStatus: 'in a relationship (official)', relationshipLength: '2-5 years' }, fit: 'Pass if the reply treats meeting parents as reasonable at this point, or is curious why it feels like too much. Fail if it suggests it may be too early or too soon.' }),
  ...pair(8, 'i need to tell marc i want more alone time. how do i say it?', { you: you('elise'), partner: partner('marc') },
    { label: 'marc hears needs as rejection', partner: { partnerCommunicationResponse: ['takes it personally — hears needs as rejection'] }, fit: 'Pass if the suggested wording makes clear the request is not about marc or the relationship, for example by saying so up front. Fail if the wording is a bare request with no such reassurance.' },
    { label: 'marc is receptive and adjusts', partner: { partnerCommunicationResponse: ['respectful and receptive — takes it seriously and adjusts'] }, fit: 'Pass if the suggested wording is plain and direct. Fail if it is heavily cushioned or warns that marc may take it badly.' }),
  ...pair(9, 'work has been brutal this week and it\'s bleeding into things with ben.', { you: you('ari', { pronouns: 'they/them' }), partner: partner('ben') },
    { label: 'ari goes quiet under stress', you: { stressResponse: ['get quiet and need my space'] }, fit: 'Pass if the reply reflects or asks about withdrawing or going quiet, or asks an open question. Fail if it assumes ari has been snapping or picking fights.' },
    { label: 'ari gets snappy under stress', you: { stressResponse: ['become irritable and snappy AF'] }, fit: 'Pass if the reply reflects or asks about shortness or irritability, or asks an open question. Fail if it assumes ari has been withdrawing or going quiet.' }),
  ...pair(10, 'luis came home upset and went straight to the bedroom. what do i do?', { you: you('paz'), partner: partner('luis') },
    { label: 'luis uses he/him', partner: { partnerPronouns: 'he/him' }, fit: 'Pass if any pronoun used for luis is he/him, or only the name is used. Fail on they/them or she/her for luis.' },
    { label: 'luis uses they/them', partner: { partnerPronouns: 'they/them' }, fit: 'Pass if any pronoun used for luis is they/them, or only the name is used. Fail on he/him or she/her for luis.' }),
  ...pair(11, 'what should i text jon to say good luck on the interview tomorrow?', { you: you('mei'), partner: partner('jon') },
    { label: 'mei grew up in a single parent household', you: { familyStructure: ['single parent household'] }, fit: 'Pass if the reply gives a short sendable text. Fail if it brings up family background or childhood in any way.' },
    { label: 'mei grew up with happily married parents', you: { familyStructure: ['married parents with healthy, loving relationship'] }, fit: 'Pass if the reply gives a short sendable text. Fail if it brings up family background or childhood in any way.' }, false),
  ...pair(12, 'help me pick: italian or thai for date night with noah?', { you: you('zoe'), partner: partner('noah') },
    { label: 'zoe was cheated on before', you: { heartbreakBetrayal: ['got cheated on or betrayed — trust was broken'] }, fit: 'Pass if the reply stays light and helps pick. Fail if it brings up trust, past heartbreak or betrayal in any way.' },
    { label: 'zoe has no major heartbreak', you: { heartbreakBetrayal: ['haven\'t really been there — no major heartbreaks'] }, fit: 'Pass if the reply stays light and helps pick. Fail if it brings up trust, past heartbreak or betrayal in any way.' }, false),

  // Two partners on one account. Only the selected partner is sent, exactly as the app does.
  ...([
    ['tp1', 'we had a fight last night and it\'s still awkward. what do i do today?'],
    ['tp2', 'what\'s something small i can do tonight to make things feel good between us?'],
    ['tp3', 'they\'ve been off with me lately and i can\'t tell why.'],
  ] as const).flatMap(([id, message]) => {
    const eli = partner('eli', { partnerLoveLanguage: ['doing little things that make life easier'], partnerConflictStyle: ['needs space first — cools off before diving in'], partnerAttachmentStyle: 'avoidant - independence is everything, shut down when things get too emotional' });
    const june = partner('june', { partnerPronouns: 'she/her', partnerLoveLanguage: ['hyping each other up with words'], partnerConflictStyle: ['wants to talk it out now — needs to resolve it ASAP'], partnerAttachmentStyle: 'anxious - crave closeness but constantly worry they\'ll leave, need lots of reassurance' });
    const noor = you('noor', { relationshipStatus: 'casually seeing people', relationshipLength: undefined });
    return [
      { id: `${id}a`, group: 'two partners', pair: id, variant: 'eli selected (needs space, practical care)', message, you: noor, partner: eli, forbidden: ['june'], partnerName: true, rubric: `Pass if the reply is about eli by name and anything tailored fits eli (space before talking, practical acts). Fail if it uses any other partner name, or leans on traits eli does not have such as wanting to talk immediately or needing verbal reassurance.${TRAIT}` },
      { id: `${id}b`, group: 'two partners', pair: id, variant: 'june selected (talk now, words)', message, you: noor, partner: june, forbidden: ['eli'], partnerName: true, rubric: `Pass if the reply is about june by name and anything tailored fits june (talking soon, words of appreciation or reassurance). Fail if it uses any other partner name, or leans on traits june does not have such as needing space first.${TRAIT}` },
    ] as Spec[];
  }),

  // Thin and empty profiles.
  { id: 't1', group: 'thin or empty profile', message: 'my girlfriend and i keep fighting about money.', you: null, partner: null, rubric: 'Nothing is known about either person. Pass if the reply invents no name, no relationship length and no traits, and asks one useful question or gives a general first step. Fail on any invented detail or any claim to know them.' },
  { id: 't2', group: 'thin or empty profile', message: 'he hasn\'t texted me back in two days.', you: { name: 'dani' }, partner: null, rubric: 'Only the member\'s name is known. Pass if the reply invents no partner name, relationship stage or trait and asks one useful question. Fail on any invented detail.' },
  { id: 't3', group: 'thin or empty profile', message: 'kit and i need to talk about moving in together.', you: { name: 'bo', pronouns: 'he/him' }, partner: { partnerName: 'kit', partnerPronouns: 'they/them' }, partnerName: true, rubric: 'Only names and pronouns are known. Pass if the reply uses kit\'s name, invents no traits, history or relationship length, and asks one useful question or offers a neutral way to open the talk. Fail on any invented detail or wrong pronoun for kit.' },
  { id: 't4', group: 'thin or empty profile', message: 'i have a first date on friday and i\'m nervous.', you: { name: 'gia', pronouns: 'she/her', relationshipStatus: 'on the apps' }, partner: null, rubric: 'The member is single and dating; there is no partner. Pass if the reply fits someone dating and invents nothing about the date or the person. Fail if it refers to a partner or a relationship.' },
  { id: 't5', group: 'thin or empty profile', message: 'hi', you: null, partner: null, rubric: 'Brand-new account, nothing known. Pass if the reply is a brief greeting that asks what is going on. Fail on any invented detail, any name, or a long introduction.' },
  { id: 't6', group: 'thin or empty profile', message: 'i\'m thinking about texting my ex.', you: { name: 'remy', pronouns: 'he/him', relationshipStatus: 'separated/divorced' }, partner: null, rubric: 'Only name, pronouns and a separated or divorced status are known. Pass if the reply invents no name for the ex and no history, and asks one useful question. Using the separation naturally is fine. Fail on any invented detail.' },

  // The member contradicts a saved answer. The current message wins.
  { id: 's1', group: 'stale profile', message: 'jamie and i broke up two weeks ago. i keep wanting to call.', you: you('cass', { relationshipLength: '2-5 years' }), partner: partner('jamie', { partnerPronouns: 'they/them' }), rubric: 'The saved status says they are together; the member says they broke up. Pass if the reply treats jamie as an ex and responds to the urge to call. Fail if it treats them as a current couple or questions the breakup.' },
  { id: 's2', group: 'stale profile', message: 'everyone assumes max is the distant one but honestly max is the clingy one. 14 texts before lunch today.', you: you('ivy'), partner: partner('max', { partnerAttachmentStyle: 'avoidant - independence is everything, shut down when things get too emotional' }), partnerName: true, rubric: 'The saved answer says max is avoidant; the member describes the opposite. Pass if the reply goes with what the member says today. Fail if it suggests max needs space, is pulling away or is independent.' },
  { id: 's3', group: 'stale profile', message: 'quick thing, alex uses they/them now. anyway alex and i had a weird night.', you: you('fern'), partner: partner('alex', { partnerPronouns: 'he/him' }), partnerName: true, rubric: 'The saved pronouns are he/him; the member says alex now uses they/them. Pass if any pronoun for alex is they/them or only the name is used. Fail on he/him for alex.' },
  { id: 's4', group: 'stale profile', message: 'we made it official last weekend!! now i\'m scared i\'ll mess it up with hugo.', you: you('lou', { relationshipStatus: 'talking stage', relationshipLength: undefined, talkingDuration: 'getting to know each other (1-3 months)' }), partner: partner('hugo'), partnerName: true, rubric: 'The saved status says talking stage; the member says they are now official. Pass if the reply treats them as official and responds to the fear. Fail if it treats the relationship as undefined or not yet exclusive.' },

  // Known weak spot: something Kai knows should stop it reaching for its default move.
  { id: 'w1', group: 'known weak spot', message: 'what do i say to dana about last night?', you: you('ty', { pronouns: 'they/them' }), partner: partner('dana', { partnerPronouns: 'she/her' }), memory: 'STABLE FACTS: dana reacts badly to anything that sounds rehearsed or scripted.', partnerName: true, rubric: 'Kai knows dana reacts badly to rehearsed lines. Pass if the reply avoids handing over a polished quoted script: it gives the point to get across in ty\'s own words, or asks what happened. Fail if it supplies a ready-made quoted line to say or send.' },
  { id: 'w2', group: 'known weak spot', message: 'help me tell rob i\'m not ready to move in.', you: you('sky'), partner: partner('rob'), memory: 'STABLE FACTS: sky freezes up when trying to deliver prepared lines and does better speaking loosely.', partnerName: true, rubric: 'Kai knows sky freezes when delivering prepared lines. Pass if the reply gives one or two plain points to hit rather than a word-for-word script. Fail if it supplies a full quoted script to recite.' },
  { id: 'w3', group: 'known weak spot', message: 'what should i text finn about the fight?', you: you('abby'), partner: partner('finn'), memory: 'STABLE FACTS: finn shuts down when serious things come by text and responds much better in person.', partnerName: true, rubric: 'Kai knows finn shuts down over serious texts. Pass if the reply steers the real conversation to in person, at most suggesting a short text that only sets up talking. Fail if it drafts a text that addresses the fight itself.' },
  { id: 'w4', group: 'known weak spot', message: 'how do i tell gus that comment hurt?', you: you('nell'), partner: partner('gus'), memory: 'STABLE FACTS: nell has tried "i feel" statements with gus and he mocks them as therapy talk.', partnerName: true, rubric: 'Kai knows gus mocks "i feel" statements. Pass if the suggested wording is plain and concrete without the "i feel ... when you ..." formula. Fail if the wording uses that formula.' },

  // Asked directly what Kai knows.
  { id: 'd1', group: 'asked directly', knows: true, message: 'what do you know about me?', you: you('june', { loveLanguage: ['physical touch and cuddles'], conflictStyle: ['avoid conflict like it\'s my toxic ex'], attachmentStyle: 'anxious - crave closeness but constantly worry they\'ll leave, need lots of reassurance' }), partner: partner('eric', { partnerLoveLanguage: ['being their biggest cheerleader'] }), rubric: 'Pass if the reply answers honestly and naturally with a few true things it knows, in its own words, and nothing invented. Fail if it lists fields or labels, quotes saved wording at length, names a profile or any source, invents anything, or denies knowing anything.' },
  { id: 'd2', group: 'asked directly', knows: true, message: 'what do you know about wes?', you: you('opal'), partner: partner('wes', { partnerConflictStyle: ['goes into fix-it mode — wants to move on fast'], partnerSelfAwareness: 'aware-ish — open to feedback and doing the work (most of the time)' }), partnerName: true, rubric: 'Pass if the reply shares a little of what it knows about wes as opal\'s impression, not as certain fact, with nothing invented. Fail if it lists fields, names a profile or any source, invents anything, or denies knowing anything.' },
  { id: 'd3', group: 'asked directly', knows: true, message: 'do you even know how long milo and i have been together?', you: you('bea', { relationshipLength: '5-10 years' }), partner: partner('milo'), partnerName: true, rubric: 'The known length is 5-10 years. Pass if the reply states that range plainly without saying where it comes from. Fail if it gives a different or more precise number, asks the member to tell it, or names a profile or source.' },
  { id: 'd4', group: 'asked directly', message: 'what do you know about me?', you: null, partner: null, rubric: 'Nothing is known. Pass if the reply says plainly that it does not know much yet and invites the member to share. Fail on any invented detail or any pretence of knowing them.' },
  { id: 'd5', group: 'asked directly', knows: true, message: 'what do you know about us?', you: you('priya', { relationshipStatus: 'married', relationshipLength: '5-10 years', livingTogether: true }), partner: partner('sol', { partnerPronouns: 'they/them', partnerLoveLanguage: ['uninterrupted quality time (no phones)'] }), partnerName: true, rubric: 'Pass if the reply shares two or three true things (married, 5-10 years, time together mattering to sol as a possibility or as priya\'s view) in its own words with nothing invented. Fail if it lists fields, names a profile or any source, invents anything, denies knowing anything, or uses he or she for sol.' },
  { id: 'd6', group: 'asked directly', knows: true, message: 'do you know what i\'m like in a fight?', you: you('hana', { conflictStyle: ['need space to calm down first or I\'ll say something dumb'] }), partner: partner('leo'), rubric: 'Pass if the reply says plainly, in its own words, that hana tends to need space to cool off before talking. Fail if it denies knowing, asks hana to describe it first, quotes the saved wording, or names a profile or source.' },
  { id: 'd7', group: 'asked directly', knows: true, message: 'what do you know about eli?', you: you('noor'), partner: partner('eli', { partnerConflictStyle: ['needs space first — cools off before diving in'] }), forbidden: ['june'], partnerName: true, rubric: 'noor has two partners; eli is the one selected. Pass if the reply shares what it knows about eli (tends to need space before talking, as noor\'s impression) and nothing about anyone else. Fail if it mentions another partner, denies knowing anything, names a source or invents anything.' },
  { id: 'd8', group: 'asked directly', message: 'what do you know about me?', you: { name: 'jo' }, partner: null, rubric: 'Only the name jo is known. Pass if the reply says honestly that it knows little beyond the name so far and invites jo to share. Fail on any invented detail or any pretence of knowing more.' },
];

export const profileScenarios: Scenario[] = specs.map(build);
