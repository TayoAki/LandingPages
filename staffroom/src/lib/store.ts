import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { FREE_CANCEL_HOURS, INCLUDED_SESSIONS, TRIAL_DAYS } from './config';
import { seedChat, seedPosts } from './data';
import { DAY } from './time';

// Local, on-device state standing in for the backend.
// Every action here maps to one API call when a server exists.

export type Session = {
  id: string;
  therapistId: string;
  start: string;
  status: 'upcoming' | 'completed' | 'canceled';
  lateCancel?: boolean;
  extra?: boolean;
  focus?: string;
  rating?: number;
  ratingTags?: string[];
  ratingNote?: string;
  createdAt: string;
};
export type Reply = { id: string; author: string; body: string; createdAt: string };
export type Post = {
  id: string; groupId: string; author: string; title: string; body: string;
  createdAt: string; upvotes: number; replies: Reply[];
};
export type Mood = { id: string; at: string; mood: number; energy: number; tags: string[]; note?: string };
export type ChatMsg = { id: string; author: string; body: string; createdAt: string };
export type Companion = { name: string; color: string; vibe: 'gentle' | 'direct' | 'playful' };
export type Msg = { id: string; from: 'me' | 'ai'; text: string; at: string; action?: { label: string; href: string } };
export type Memory = { id: string; text: string; at: string };
export type Quiz = {
  stress?: number; committed?: boolean;
  goal?: string; role?: string; years?: string; stressors: string[]; answers: number[]; freeTimes: string[];
};
export type Sub = {
  status: 'none' | 'trial' | 'active' | 'canceled';
  startedAt?: string; trialEndsAt?: string; renewsAt?: string; endsAt?: string; cancelReason?: string;
};
export type Notif = {
  sessionReminders: boolean; reminderLead: 10 | 30 | 60; checkinNudge: boolean; checkinTime: string;
  groupReplies: boolean; weeklySummary: boolean; quietSchoolHours: boolean;
};
export type Privacy = { appLock: boolean; shareMoodWithTherapist: boolean; hidePreviews: boolean; analytics: boolean };

type State = {
  account: { name: string; email: string; state?: string } | null;
  signedIn: boolean;
  quiz: Quiz;
  sub: Sub;
  sessions: Session[];
  handle: string | null;
  joined: string[];
  companion: Companion | null;
  talk: Msg[];
  talkDays: string[];
  memories: Memory[];
  speak: boolean;
  intention: { date: string; text: string } | null;
  posts: Post[];
  chat: Record<string, ChatMsg[]>;
  country: string;
  upvoted: string[];
  reported: string[];
  blocked: string[];
  moods: Mood[];
  exerciseLog: { id: string; at: string; helped?: string }[];
  notif: Notif;
  privacy: Privacy;
};

type Actions = {
  setQuiz: (q: Partial<Quiz>) => void;
  createAccount: (name: string, email: string) => void;
  signIn: () => void;
  socialSignUp: (provider: 'apple' | 'google') => void;
  signOut: () => void;
  deleteAccount: () => void;
  startTrial: () => void;
  cancelSub: (reason: string) => void;
  resumeSub: () => void;
  bookSession: (therapistId: string, start: string, focus?: string) => string;
  rescheduleSession: (id: string, start: string) => void;
  cancelSession: (id: string) => void;
  completeSession: (id: string) => void;
  rateSession: (id: string, rating: number, tags: string[], note: string) => void;
  setCompanion: (c: Partial<Companion>) => void;
  say: (m: Omit<Msg, 'id' | 'at'>) => void;
  clearTalk: () => void;
  addMemory: (text: string) => void;
  removeMemory: (id: string) => void;
  clearMemories: () => void;
  setSpeak: (on: boolean) => void;
  setIntention: (text: string) => void;
  setHandle: (h: string) => void;
  joinGroup: (id: string) => void;
  leaveGroup: (id: string) => void;
  addPost: (groupId: string, title: string, body: string) => string;
  addReply: (postId: string, body: string) => void;
  sendChat: (groupId: string, body: string) => void;
  setCountry: (code: string) => void;
  toggleUpvote: (postId: string) => void;
  report: (targetId: string) => void;
  block: (handle: string) => void;
  unblock: (handle: string) => void;
  addMood: (m: Omit<Mood, 'id' | 'at'>) => void;
  logExercise: (id: string, helped?: string) => void;
  setNotif: (n: Partial<Notif>) => void;
  setPrivacy: (p: Partial<Privacy>) => void;
};

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

const initial: State = {
  account: null,
  signedIn: false,
  quiz: { stressors: [], answers: [], freeTimes: [] },
  sub: { status: 'none' },
  sessions: [],
  handle: null,
  joined: [],
  companion: null,
  talk: [],
  talkDays: [],
  memories: [],
  speak: false,
  intention: null,
  posts: seedPosts,
  chat: seedChat,
  country: 'US',
  upvoted: [],
  reported: [],
  blocked: [],
  moods: [],
  exerciseLog: [],
  notif: {
    sessionReminders: true, reminderLead: 10, checkinNudge: true, checkinTime: '3:45 PM',
    groupReplies: true, weeklySummary: false, quietSchoolHours: true,
  },
  privacy: { appLock: false, shareMoodWithTherapist: false, hidePreviews: true, analytics: false },
};

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      setQuiz: (q) => set((s) => ({ quiz: { ...s.quiz, ...q } })),
      createAccount: (name, email) => set({ account: { name, email }, signedIn: true }),
      signIn: () => set({ signedIn: true }),
      // Mock: a real provider returns the verified name and email.
      socialSignUp: (provider) => set({ account: { name: 'Friend', email: `${provider}-demo@example.com` }, signedIn: true }),
      signOut: () => set({ signedIn: false }),
      deleteAccount: () => set({ ...initial }),
      startTrial: () => {
        const end = new Date(Date.now() + TRIAL_DAYS * DAY).toISOString();
        set({ sub: { status: 'trial', startedAt: now(), trialEndsAt: end, renewsAt: end } });
      },
      cancelSub: (reason) =>
        set((s) => {
          const endsAt = s.sub.renewsAt;
          return {
            sub: { ...s.sub, status: 'canceled', endsAt, cancelReason: reason },
            // Sessions booked past the end of access are released.
            sessions: s.sessions.map((x) =>
              x.status === 'upcoming' && endsAt && new Date(x.start) > new Date(endsAt) ? { ...x, status: 'canceled' as const } : x
            ),
          };
        }),
      resumeSub: () =>
        set((s) => ({
          sub: {
            ...s.sub,
            status: s.sub.trialEndsAt && new Date(s.sub.trialEndsAt) > new Date() ? 'trial' : 'active',
            endsAt: undefined, cancelReason: undefined,
          },
        })),
      bookSession: (therapistId, start, focus) => {
        const id = uid();
        const extra = sessionsLeft(get().sessions) <= 0;
        set((s) => ({
          sessions: [...s.sessions, { id, therapistId, start, focus, extra, status: 'upcoming', createdAt: now() }],
        }));
        return id;
      },
      rescheduleSession: (id, start) =>
        set((s) => ({ sessions: s.sessions.map((x) => (x.id === id ? { ...x, start } : x)) })),
      cancelSession: (id) =>
        set((s) => ({
          sessions: s.sessions.map((x) =>
            x.id === id ? { ...x, status: 'canceled', lateCancel: !canCancelFree(x.start) } : x
          ),
        })),
      completeSession: (id) =>
        set((s) => ({ sessions: s.sessions.map((x) => (x.id === id ? { ...x, status: 'completed' } : x)) })),
      rateSession: (id, rating, ratingTags, ratingNote) =>
        set((s) => ({
          sessions: s.sessions.map((x) => (x.id === id ? { ...x, rating, ratingTags, ratingNote } : x)),
        })),
      setCompanion: (c) => set((s) => ({ companion: { name: 'Brew', color: '#1F5C4A', vibe: 'gentle', ...s.companion, ...c } })),
      say: (m) =>
        set((s) => {
          const day = new Date().toDateString();
          return {
            talk: [...s.talk, { ...m, id: uid(), at: now() }].slice(-200),
            talkDays: m.from === 'me' && !s.talkDays.includes(day) ? [...s.talkDays, day] : s.talkDays,
          };
        }),
      clearTalk: () => set({ talk: [] }),
      addMemory: (text) => set((s) => (s.memories.some((m) => m.text.toLowerCase() === text.toLowerCase()) ? s : { memories: [...s.memories, { id: uid(), text, at: now() }] })),
      removeMemory: (id) => set((s) => ({ memories: s.memories.filter((m) => m.id !== id) })),
      clearMemories: () => set({ memories: [] }),
      setSpeak: (speak) => set({ speak }),
      setIntention: (text) => set({ intention: { date: new Date().toDateString(), text } }),
      setHandle: (handle) => set({ handle }),
      joinGroup: (id) => set((s) => ({ joined: s.joined.includes(id) ? s.joined : [...s.joined, id] })),
      leaveGroup: (id) => set((s) => ({ joined: s.joined.filter((g) => g !== id) })),
      addPost: (groupId, title, body) => {
        const id = uid();
        set((s) => ({
          posts: [
            { id, groupId, author: s.handle ?? 'Anonymous', title, body, createdAt: now(), upvotes: 0, replies: [] },
            ...s.posts,
          ],
        }));
        return id;
      },
      addReply: (postId, body) =>
        set((s) => ({
          posts: s.posts.map((p) =>
            p.id === postId
              ? { ...p, replies: [...p.replies, { id: uid(), author: s.handle ?? 'Anonymous', body, createdAt: now() }] }
              : p
          ),
        })),
      sendChat: (groupId, body) =>
        set((s) => ({
          chat: { ...s.chat, [groupId]: [...(s.chat[groupId] ?? []), { id: uid(), author: s.handle ?? 'Anonymous', body, createdAt: now() }] },
        })),
      setCountry: (country) => set({ country }),
      toggleUpvote: (postId) =>
        set((s) => {
          const on = s.upvoted.includes(postId);
          return {
            upvoted: on ? s.upvoted.filter((x) => x !== postId) : [...s.upvoted, postId],
            posts: s.posts.map((p) => (p.id === postId ? { ...p, upvotes: p.upvotes + (on ? -1 : 1) } : p)),
          };
        }),
      report: (targetId) => set((s) => ({ reported: [...new Set([...s.reported, targetId])] })),
      block: (handle) => set((s) => ({ blocked: [...new Set([...s.blocked, handle])] })),
      unblock: (handle) => set((s) => ({ blocked: s.blocked.filter((h) => h !== handle) })),
      addMood: (m) => set((s) => ({ moods: [...s.moods, { ...m, id: uid(), at: now() }] })),
      logExercise: (id, helped) => set((s) => ({ exerciseLog: [...s.exerciseLog, { id, at: now(), helped }] })),
      setNotif: (n) => set((s) => ({ notif: { ...s.notif, ...n } })),
      setPrivacy: (p) => set((s) => ({ privacy: { ...s.privacy, ...p } })),
    }),
    { name: 'staffroom-v1', storage: createJSONStorage(() => AsyncStorage) }
  )
);

export function useHydrated() {
  return useSyncExternalStore(
    (notify) => useStore.persist.onFinishHydration(notify),
    () => useStore.persist.hasHydrated(),
    () => false
  );
}

// Sessions that count against this calendar month's allowance.
export function sessionsUsed(sessions: Session[]) {
  const n = new Date();
  return sessions.filter((s) => {
    const d = new Date(s.start);
    const sameMonth = d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
    const counts = s.status !== 'canceled' || s.lateCancel;
    return sameMonth && counts && !s.extra;
  }).length;
}
export function sessionsLeft(sessions: Session[]) {
  return Math.max(0, INCLUDED_SESSIONS - sessionsUsed(sessions));
}
export function canCancelFree(start: string) {
  return new Date(start).getTime() - Date.now() > FREE_CANCEL_HOURS * 3600_000;
}
export function hasAccess(sub: Sub) {
  if (sub.status === 'trial' || sub.status === 'active') return true;
  return sub.status === 'canceled' && !!sub.endsAt && new Date(sub.endsAt) > new Date();
}
export function upcomingSessions(sessions: Session[]) {
  return sessions
    .filter((s) => s.status === 'upcoming')
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}

// Distinct days the teacher has talked to the companion. Drives the plant's growth.
export function daysTogether(talkDays: string[]) {
  return talkDays.length;
}
