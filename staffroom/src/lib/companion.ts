import { therapistById } from './data';
import { Companion, Memory, Mood, Msg, Quiz, Session } from './store';
import { dayLabel, timeLabel } from './time';

// The companion's brain.
//
// Two layers:
// 1. Safety runs on the device, always, before anything else. A message that
//    sounds like a crisis never goes to a model; it gets the hotline reply.
// 2. Replies come from the server in `server/companion.mjs` when
//    EXPO_PUBLIC_COMPANION_URL is set. Otherwise a small scripted responder
//    answers, so the app works offline and in demos.
//
// The companion is an AI and says so. It is not a therapist and hands off to
// one (or to a group, or a reset) whenever that would help more.

export type Reply = { text: string; action?: Msg['action']; memory?: string };
export type Ctx = {
  name: string;
  companion: Companion;
  quiz: Quiz;
  memories: Memory[];
  sessions: Session[];
  moods: Mood[];
};

export const VIBES: { id: Companion['vibe']; label: string; blurb: string }[] = [
  { id: 'gentle', label: 'Gentle', blurb: 'Soft, patient, never in a hurry.' },
  { id: 'direct', label: 'Straight-talking', blurb: 'Kind, and says it plainly.' },
  { id: 'playful', label: 'Playful', blurb: 'Warm with a sense of humor.' },
];
export const COLORS = ['#1F5C4A', '#D9654C', '#6B4E9B', '#2F6F8F', '#C58A1E'];
export const NAME_IDEAS = ['Brew', 'Juniper', 'Moss', 'Chalky', 'Pip'];

export const INTENTIONS = [
  { theme: 'Protect your time', text: 'Leave at contract time, without apologizing' },
  { theme: 'Be kind to yourself', text: 'Name one thing you handled well today' },
  { theme: 'Find your people', text: 'Tell one colleague something true about your week' },
  { theme: 'Rest', text: 'Take your whole lunch, away from your desk' },
  { theme: 'Let it be enough', text: 'Stop grading at a time you choose in advance' },
  { theme: 'Notice the good', text: 'Write down one student moment that made you smile' },
];
export function todaysIntentions() {
  const d = new Date();
  const start = (d.getDate() + d.getMonth()) % INTENTIONS.length;
  return [0, 1, 2].map((i) => INTENTIONS[(start + i * 2) % INTENTIONS.length]);
}

const CRISIS = /\b(kill(ing)? myself|suicid\w*|end(ing)? (it all|my life)|take my (own )?life|want to die|wanna die|better off (dead|without me)|don'?t want to (be here|live|exist)|no reason to live|hurt(ing)? myself|self[- ]?harm|cut(ting)? myself|overdos\w*)\b/i;

export function isCrisis(text: string) {
  return CRISIS.test(text);
}

function crisisReply(ctx: Ctx): Reply {
  return {
    text: `${ctx.name}, I am really glad you told me. I am an AI, so I cannot keep you safe on my own, and you deserve a person right now. Please call or text 988, or tap below. If you are in immediate danger, call 911. I will stay right here while you do.`,
    action: { label: 'Get help now', href: '/crisis' },
  };
}

const pick = <T,>(list: T[], seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return list[h % list.length];
};

// Adjusts wording to the chosen personality.
function voice(vibe: Companion['vibe'], gentle: string, direct: string, playful: string) {
  return vibe === 'direct' ? direct : vibe === 'playful' ? playful : gentle;
}

const REMEMBER = /^(?:please\s+)?(?:remember|don'?t forget)(?:\s+that)?[\s:,]+(.{3,160})$/i;

type Rule = { test: RegExp; skip?: RegExp; reply: (ctx: Ctx, text: string) => Reply };

const RULES: Rule[] = [
  {
    test: /\b(are you (real|human|a (person|bot|robot|therapist))|who are you|what are you)\b/i,
    reply: (c) => ({
      text: `I am ${c.companion.name}, an AI companion. Not a person and not a therapist. I am good for thinking out loud, a reset between classes, and remembering what matters to you. When you need a human, I will help you get to one.`,
      action: { label: 'See therapists', href: '/(tabs)/therapy' },
    }),
  },
  {
    test: /\b(principal|admin(istration|istrator)?|vice principal|superintendent|written up|write[- ]up|observation|evaluat\w+)\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'That sounds heavy. Being watched and judged by the people who are supposed to back you wears a person down. What happened?',
        'That is a lot of pressure from the people who should be backing you. Tell me exactly what was said.',
        'Ah, the front office strikes again. Tell me everything, and leave nothing out.'
      ),
      action: { label: 'Reset after an admin meeting', href: '/exercise/e5' },
    }),
  },
  {
    test: /\b(quit|quitting|leave teaching|leaving teaching|resign\w*|another job|career change|can'?t do this (anymore|any more))\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'Thinking about leaving does not make you a bad teacher. It means something has to change. What would have to be different for staying to feel possible?',
        'Looking at the door is information, not betrayal. What is the one thing that would have to change for you to stay?',
        'You are allowed to window-shop other lives. What is pulling you out, and what is still holding you in?'
      ),
      action: { label: 'Talk it through with a therapist', href: '/(tabs)/therapy' },
    }),
  },
  {
    test: /\b(student|kid|class|classroom|behaviou?r|threw|yell\w*|scream\w*|fight|disrespect\w*)\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'That would rattle anyone. Your body is probably still braced for it. Do you want to tell me what happened, or settle your nervous system first?',
        'That is a rough one. Two options: walk me through it, or take three minutes to come down first. Which?',
        'Oof. That class owes you a quiet afternoon. Want to vent first, or breathe first?'
      ),
      action: { label: 'Reset after a hard class', href: '/exercise/e3' },
    }),
  },
  {
    test: /\b(parent|parents|email|emails|inbox)\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'Those messages can sit in your chest all day. You do not have to answer it right now. Want to get steady before you open it?',
        'An email is words on a screen, and it can wait until tomorrow. Get steady first, then read it once.',
        'The dreaded inbox. It will still be there in three minutes, sadly. Shall we get you steady first?'
      ),
      action: { label: 'Parent email reset', href: '/exercise/e4' },
    }),
  },
  {
    test: /\b(sunday|monday|dread\w*|tomorrow|can'?t sleep|not sleeping|insomnia|awake)\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'That dread is your body rehearsing a day that has not happened yet. Tonight is still yours. What is the one part of tomorrow you are most worried about?',
        'Your body is rehearsing tomorrow. Name the single worst part, and we will make just that part smaller.',
        'Sunday night: the worst episode of the week, on repeat. What is the scene you are dreading most?'
      ),
      action: { label: 'Sunday night reset', href: '/exercise/e6' },
    }),
  },
  {
    test: /\b(tired|exhaust\w*|drained|burn(ed|t)? ?out|empty|overwhelm\w*|too much|grading|workload|behind)\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'Of course you are. You have been giving more than you have for a while. What is taking the most out of you this week?',
        'That is burnout talking, and it is not a character flaw. What is the single biggest drain right now?',
        'You are running on fumes and a cold coffee. I would know. What is draining the tank fastest?'
      ),
      action: { label: 'Talk to a therapist today', href: '/(tabs)/therapy' },
    }),
  },
  {
    test: /\b(alone|lonely|no one|nobody|isolated|only one)\b/i,
    reply: () => ({
      text: 'You are not the only one, even when it feels that way. There are teachers in the groups saying this exact thing tonight. Would it help to read a few?',
      action: { label: 'Find your people', href: '/(tabs)/groups' },
    }),
  },
  {
    test: /\b(anxious|anxiety|panic\w*|nervous|stress\w*|worried|worry|heart racing|can'?t breathe)\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'Let us slow it down together. A longer breath out tells your body it is safe. Want to do one minute with me?',
        'Your body is in alarm mode. One minute of slow exhales will bring it down. Ready?',
        'Your nervous system has had too much coffee and I say that with love. One minute of breathing?'
      ),
      action: { label: 'One-minute reset', href: '/exercise/e1' },
    }),
  },
  {
    test: /\b(good|great|better|happy|proud|won|win|nailed|went well|thank(s| you))\b/i,
    skip: /\b(not|no|never|isn'?t|wasn'?t|don'?t|didn'?t)\s+(\w+\s+)?(good|great|better|happy|well)\b/i,
    reply: (c) => ({
      text: voice(
        c.companion.vibe,
        'I love hearing that. Stay with it for a second before the day moves on. What made it go well?',
        'Good. Notice it. What did you do that made that happen?',
        'Look at you! I am doing a small victory wobble. What was the secret?'
      ),
    }),
  },
  {
    test: /\b(help|what should i do|advice|don'?t know what to do)\b/i,
    reply: () => ({
      text: 'I can listen, walk you through a short reset, or get you fifteen minutes with a licensed therapist today. Which would help most right now?',
      action: { label: 'See who is free today', href: '/(tabs)/therapy' },
    }),
  },
];

const FALLBACKS = [
  'I am listening. Tell me more about that.',
  'That makes sense. What part of it is sitting with you most?',
  'Thank you for telling me. How long has it felt this way?',
  'I hear you. What would make today even a little lighter?',
];

export function localReply(text: string, ctx: Ctx): Reply {
  const remember = text.trim().match(REMEMBER);
  if (remember) {
    const fact = remember[1].replace(/[.!]+$/, '');
    return { text: `Got it. I will remember that ${fact.charAt(0).toLowerCase()}${fact.slice(1)}.`, memory: fact.charAt(0).toUpperCase() + fact.slice(1) };
  }
  const rule = RULES.find((r) => r.test.test(text) && !(r.skip && r.skip.test(text)));
  if (rule) return rule.reply(ctx, text);
  return { text: pick(FALLBACKS, text) };
}

// What the companion says when you open the app.
export function greeting(ctx: Ctx): Reply {
  const hour = new Date().getHours();
  const next = ctx.sessions.filter((s) => s.status === 'upcoming').sort((a, b) => +new Date(a.start) - +new Date(b.start))[0];
  const lastMood = ctx.moods[ctx.moods.length - 1];
  if (next) {
    const t = therapistById(next.therapistId);
    return {
      text: `Hi ${ctx.name}. You have ${t ? t.name.split(' ')[0] : 'your therapist'} ${dayLabel(next.start).toLowerCase()} at ${timeLabel(next.start)}. Anything you want to get straight in your head before then?`,
      action: { label: 'Session details', href: `/session/${next.id}` },
    };
  }
  if (lastMood && lastMood.mood <= 2 && Date.now() - +new Date(lastMood.at) < 36 * 3600_000) {
    return { text: `Hi ${ctx.name}. Last time you checked in, it was a rough one. How are you holding up now?` };
  }
  const stressor = ctx.quiz.stressors[0]?.toLowerCase();
  if (hour < 9) return { text: `Morning, ${ctx.name}. How are you feeling about today?` };
  if (hour < 15) return { text: `Hi ${ctx.name}. How is the day treating you so far?` };
  if (hour < 19) return { text: `Hi ${ctx.name}. The bell has rung. How did today go${stressor ? `, especially with ${stressor}` : ''}?` };
  return { text: `Evening, ${ctx.name}. Are you managing to leave school at school tonight?` };
}

export function firstHello(ctx: Ctx): string {
  return `Hi ${ctx.name}, I am ${ctx.companion.name}. I am an AI, not a therapist, and I live in your pocket. Tell me about your day whenever you like. I will remember what matters, and when you need a human I will get you to one.`;
}

// The companion speaks first: an introduction once, then a fresh hello after a gap of four hours.
export function openingLine(ctx: Ctx, talk: Msg[]): Reply | null {
  const last = talk[talk.length - 1];
  if (!last) return { text: firstHello(ctx) };
  if (Date.now() - +new Date(last.at) > 4 * 3600_000) return greeting(ctx);
  return null;
}

// Memories the companion starts with, taken from onboarding answers.
export function seedMemories(quiz: Quiz): string[] {
  const out: string[] = [];
  if (quiz.role) out.push(`Teaches ${quiz.role.toLowerCase()}`);
  if (quiz.years) out.push(`Teaching experience: ${quiz.years.toLowerCase()}`);
  if (quiz.stressors.length) out.push(`Hardest right now: ${quiz.stressors.join(', ').toLowerCase()}`);
  return out;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const URL = process.env.EXPO_PUBLIC_COMPANION_URL;

export async function getReply(text: string, history: Msg[], ctx: Ctx): Promise<Reply> {
  if (isCrisis(text)) return crisisReply(ctx);
  const local = localReply(text, ctx);
  if (!URL || local.memory) {
    await wait(650 + Math.min(900, local.text.length * 6));
    return local;
  }
  try {
    const res = await fetch(`${URL.replace(/\/$/, '')}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [...history.slice(-20).map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', content: m.text })), { role: 'user', content: text }],
        profile: {
          name: ctx.name, companion: ctx.companion.name, vibe: ctx.companion.vibe,
          role: ctx.quiz.role, stressors: ctx.quiz.stressors, memories: ctx.memories.map((m) => m.text),
        },
      }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data: { text?: string } = await res.json();
    if (!data.text) throw new Error('empty');
    // The model writes the words. The suggested next step still comes from the local rules.
    return { text: data.text, action: local.action };
  } catch {
    return local;
  }
}
