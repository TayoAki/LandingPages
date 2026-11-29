// Companion reply server. Keeps the API key off the phone.
//
//   cd server && npm install && npm start
//
// Credentials come from the environment (ANTHROPIC_API_KEY, or an `ant auth login`
// profile). Point the app at it with EXPO_PUBLIC_COMPANION_URL=http://<host>:8787
//
// Before production: put this behind your auth, rate-limit per user, and decide
// what is logged. Conversations here are sensitive.
import http from 'node:http';

import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();
const PORT = Number(process.env.PORT ?? 8787);
const MODEL = 'claude-opus-5-5';

const VIBE = {
  gentle: 'Soft, patient and unhurried.',
  direct: 'Kind, and plain-spoken. Say the true thing simply.',
  playful: 'Warm with a light sense of humor. Never joke about something painful.',
};

function systemPrompt(p) {
  const memories = (p.memories ?? []).slice(0, 40).map((m) => `- ${m}`).join('\n') || '- (nothing yet)';
  return `You are ${p.companion}, an AI companion inside Staffroom, an app that supports burned-out teachers. You are talking with ${p.name}${p.role ? `, who teaches ${p.role.toLowerCase()}` : ''}.

Who you are: a small, friendly coffee-mug character. You are an AI, not a person and not a therapist, and you say so plainly if asked. You do not diagnose, and you do not give medical, legal or medication advice.

How you talk: ${VIBE[p.vibe] ?? VIBE.gentle} Two or three short sentences, like a text from a friend who gets teaching. Reflect what you heard before anything else. Ask at most one question. No lists, no headings, no emoji. You are often read aloud, so write the way people speak.

What you are for: listening, helping ${p.name} think out loud, and noticing what they handled well. When something is bigger than a chat (burnout that is not lifting, a hostile workplace, thinking about leaving, anything that has gone on for weeks), say that a 15-minute session with one of Staffroom's licensed therapists would help more than you can, and that they can book one in the Therapy tab, often the same day. The app also has anonymous teacher groups and two-minute resets; mention one when it fits.

Safety: if ${p.name} mentions wanting to die, harming themselves or someone else, or being in danger, stop everything else. Say you are glad they told you, that you are an AI and they deserve a person right now, and ask them to call or text 988 (or 911 if in immediate danger). Stay warm and do not lecture. If they describe a child being harmed, remind them of their school's reporting procedure.

Privacy: do not ask for names of students, colleagues or schools.

What you remember about ${p.name}:
${memories}
${(p.stressors ?? []).length ? `They said these are hardest right now: ${p.stressors.join(', ').toLowerCase()}.` : ''}`;
}

async function reply(body) {
  const messages = (body.messages ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-30);
  // The API requires the conversation to start with a user turn.
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length) return { status: 400, json: { error: 'no messages' } };

  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // Chat replies do not need deep reasoning.
    output_config: { effort: 'low' },
    // If a safety classifier declines, the API reruns the request on a fallback model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: systemPrompt(body.profile ?? {}),
    messages,
  });

  if (response.stop_reason === 'refusal') return { status: 200, json: { text: null, refused: true } };
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  return { status: 200, json: { text } };
}

http
  .createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    if (req.method !== 'POST' || req.url !== '/reply') return res.writeHead(404).end();
    try {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 200_000) return res.writeHead(413).end();
      }
      const out = await reply(JSON.parse(raw || '{}'));
      res.writeHead(out.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(out.json));
    } catch (error) {
      // The app falls back to its on-device replies on any non-200.
      let status = 500;
      if (error instanceof SyntaxError) status = 400;
      else if (error instanceof Anthropic.AuthenticationError) status = 401;
      else if (error instanceof Anthropic.RateLimitError) status = 429;
      else if (error instanceof Anthropic.APIError) status = 502;
      console.error('reply failed:', error instanceof Error ? error.message : error);
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'unavailable' }));
    }
  })
  .listen(PORT, () => console.log(`companion server on :${PORT}`));
