# Staffroom

A React Native (Expo SDK 58, Expo Router) app: $19/month therapy for burned-out teachers.
An AI companion you talk to every day, 15-minute video sessions with licensed therapists,
anonymous peer groups and short guided resets for classroom situations.

## Run it

```bash
npm install
```

```bash
npx expo start
```

Press `i` for the iOS simulator, `a` for Android, or `w` for web. Typecheck with `npm run typecheck`.

## The companion

The home tab is a character you talk to, in the style of Tolan. It has a name, color and
personality you choose (`meet`), remembers what you tell it (`memories`), offers one
intention a day, and has a plant that grows each day you talk (`companion`).

- `src/lib/companion.ts` holds the logic. Crisis language is caught on the device first and
  always gets the hotline reply; it is never sent to a model.
- Without configuration, replies come from a small scripted responder in that file.
- For real replies, run the server and point the app at it:

```bash
cd server && npm install && ANTHROPIC_API_KEY=... npm start
```

```bash
EXPO_PUBLIC_COMPANION_URL=http://localhost:8787 npx expo start
```

The server (`server/companion.mjs`) calls Claude Opus 5.5 with a refusal fallback enabled.
It has no auth or rate limiting yet; add both before exposing it.

## The 17 flows

| # | Flow | Route files (`src/app/`) |
|---|---|---|
| 1 | Onboarding and burnout check | `welcome`, `quiz`, `signup`, `meet` |
| 2 | Personalized plan reveal | `plan` |
| 3 | Paywall and subscribe | `paywall` |
| 4 | Log in and account recovery | `login`, `verify` |
| 5 | Find a therapist | `(tabs)/therapy`, `therapist/[id]` |
| 6 | Book a same-day 15-minute session | `therapist/[id]`, `book`, `booked` |
| 7 | Reschedule or cancel a session | `session/[id]`, `reschedule`, `cancel-session` |
| 8 | Join the video session | `call/[id]` |
| 9 | Rate the session | `rate/[id]` |
| 10 | Browse and join an anonymous group | `(tabs)/groups`, `group/[id]` |
| 11 | Post and reply in a group | `group/[id]`, `post/[id]`, `new-post` |
| 12 | Report or block | `post/[id]` (in-sheet report and block), `privacy` (unblock) |
| 13 | Guided exercise | `(tabs)/tools`, `exercise/[id]` |
| 14 | Daily mood check-in | `checkin`, `mood` |
| 15 | Crisis help | `crisis` (banner on every therapy and group screen) |
| 16 | Manage or cancel subscription | `subscription` |
| 17 | Settings, notifications and privacy | `(tabs)/profile`, `notifications`, `privacy` |

`(tabs)/index` is the companion home. Its menu links into most of the flows.

## Layout

- `src/app/` screens, one file per route
- `src/lib/config.ts` price, trial length, session allowance, demo mode
- `src/lib/store.ts` all app state (Zustand, persisted to AsyncStorage)
- `src/lib/data.ts` seed therapists, groups, posts, exercises, quiz, hotlines
- `src/lib/ui.tsx`, `src/lib/blocks.tsx` shared components
- `src/lib/art.tsx` mascot, therapist portraits and illustrations (SVG)
- `src/lib/billing.ts` purchase boundary

## What is mocked

There is no backend yet. Everything below runs on local state and is marked `TODO(production)` in code.

- **Accounts and login:** stored on the device. Any 8+ character password and any 6-digit code are accepted. Apple and Google buttons create a demo account without contacting either provider.
- **Payments:** `billing.ts` returns success after a delay. Wire it to RevenueCat or StoreKit.
- **Video:** the call screen has real camera and microphone permissions, a local self-view, the timer and controls. The therapist tile is a placeholder until a HIPAA-eligible video SDK is connected.
- **Therapists, availability, groups, posts:** seed data in `data.ts` and generated slots in `time.ts`.
- **Notifications, app lock, app-switcher privacy:** preferences are saved but nothing is scheduled or enforced.
- **Moderation and reports:** reports hide content locally. No moderator queue exists.
- **Companion replies:** scripted on the device unless the server is running. The server call has not been exercised against the live API in this repo's checks.
- **Voice:** replies can be read aloud. Speaking to the companion is not built; use keyboard dictation.
- **Chat:** group live chat and in-call chat are local only. Nobody else receives the messages.
- **Therapist portraits:** drawn illustrations in `art.tsx`, not photos.

## Check before launch

- The 44% and 76% figures in onboarding (`STATS` in `data.ts`) come from the product brief and need a cited source.
- Crisis numbers for each country (`HOTLINES_BY_COUNTRY`) should be verified by a clinical lead.
- There are no user reviews or ratings anywhere in the app. Add real ones to the paywall when they exist.

`DEMO_MODE` in `config.ts` lets you join a session at any time. Set it to `false` to restrict joining to five minutes before the start.
