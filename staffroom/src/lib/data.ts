// Seed content. In production this comes from the API.

export type Therapist = {
  id: string;
  name: string;
  credential: string;
  licensedIn: string[];
  years: number;
  formerTeacher: boolean;
  languages: string[];
  specialties: string[];
  bio: string;
  approach: string;
};

export const SPECIALTIES = [
  'Burnout',
  'Workplace toxicity',
  'Classroom stress',
  'Anxiety',
  'Boundaries',
  'Compassion fatigue',
  'Career decisions',
  'Grief & loss',
];

export const therapists: Therapist[] = [
  {
    id: 't1',
    name: 'Dana Whitfield',
    credential: 'LCSW',
    licensedIn: ['CA', 'OR', 'WA'],
    years: 11,
    formerTeacher: true,
    languages: ['English'],
    specialties: ['Burnout', 'Boundaries', 'Classroom stress'],
    bio: 'Taught 7th grade English for six years before becoming a therapist. Works with teachers who are exhausted and not sure they can keep going.',
    approach: 'Practical and direct. You leave each session with one thing to try before the next bell.',
  },
  {
    id: 't2',
    name: 'Marcus Oyelaran',
    credential: 'LPC',
    licensedIn: ['TX', 'OK', 'NM'],
    years: 9,
    formerTeacher: false,
    languages: ['English', 'Spanish'],
    specialties: ['Workplace toxicity', 'Anxiety', 'Career decisions'],
    bio: 'Specializes in difficult workplaces: hostile administrators, staff conflict and the decision of whether to stay.',
    approach: 'Calm and structured. Helps you separate what you can change from what you cannot.',
  },
  {
    id: 't3',
    name: 'Priya Raman',
    credential: 'LMFT',
    licensedIn: ['NY', 'NJ', 'CT'],
    years: 14,
    formerTeacher: false,
    languages: ['English', 'Hindi', 'Tamil'],
    specialties: ['Compassion fatigue', 'Grief & loss', 'Burnout'],
    bio: 'Works with educators carrying their students’ hardest stories home with them.',
    approach: 'Warm and steady. Makes room for what you have been holding in during the school day.',
  },
  {
    id: 't4',
    name: 'Elena Brandt',
    credential: 'PsyD',
    licensedIn: ['IL', 'WI', 'MI', 'OH'],
    years: 8,
    formerTeacher: true,
    languages: ['English', 'German'],
    specialties: ['Classroom stress', 'Anxiety', 'Boundaries'],
    bio: 'Former special education teacher. Focuses on behavior-heavy classrooms and the stress that follows you home.',
    approach: 'Skills-based. Short tools you can use in the hallway between periods.',
  },
  {
    id: 't5',
    name: 'Jerome Castillo',
    credential: 'LCSW',
    licensedIn: ['FL', 'GA', 'NC'],
    years: 12,
    formerTeacher: false,
    languages: ['English', 'Spanish'],
    specialties: ['Career decisions', 'Burnout', 'Workplace toxicity'],
    bio: 'Helps mid-career teachers decide what comes next without guilt.',
    approach: 'Reflective and honest. No pressure to stay or to leave.',
  },
];

export const LANGUAGES = ['English', 'Spanish', 'Hindi', 'German', 'Tamil'];

export const therapistById = (id: string) => therapists.find((t) => t.id === id);

export type Group = {
  id: string;
  name: string;
  blurb: string;
  members: number;
  tint: string;
  icon: string;
};

export const groups: Group[] = [
  { id: 'g1', name: 'Year one to three', blurb: 'New teachers finding their feet.', members: 2140, tint: '#E3EFE9', icon: 'leaf-outline' },
  { id: 'g2', name: 'Difficult admin', blurb: 'When the hardest part of the job is the front office.', members: 3312, tint: '#FBE6E0', icon: 'business-outline' },
  { id: 'g3', name: 'Behavior-heavy classrooms', blurb: 'For the days the lesson plan never stood a chance.', members: 2876, tint: '#FCF1D2', icon: 'thunderstorm-outline' },
  { id: 'g4', name: 'Thinking about leaving', blurb: 'Talk it through with people who will not judge either choice.', members: 4051, tint: '#E9E3F5', icon: 'walk-outline' },
  { id: 'g5', name: 'Special education', blurb: 'Caseloads, paperwork and the kids who make it worth it.', members: 1594, tint: '#DCE9F5', icon: 'heart-outline' },
  { id: 'g6', name: 'Sunday night', blurb: 'The dread is easier with company.', members: 5230, tint: '#F3D6E2', icon: 'moon-outline' },
];

export const groupById = (id: string) => groups.find((g) => g.id === id);

export const GROUP_RULES = [
  'No names of students, colleagues, schools or districts.',
  'Support first. Advice only when someone asks for it.',
  'What is shared here stays here.',
  'If someone seems in danger, use Report so a moderator can reach out.',
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const seedPosts = [
  {
    id: 'p1', groupId: 'g2', author: 'TiredGlobe', title: 'Written up for leaving at contract time',
    body: 'My principal put a note in my file because I left at 3:30 two days in a row. I had a doctor appointment both days. I am so tired of being treated like I owe them my evenings.',
    createdAt: hoursAgo(2), upvotes: 48,
    replies: [
      { id: 'r1', author: 'QuietStapler', body: 'You do not owe them your evenings. I started keeping a dated log of everything like this and it helped when I went to my union rep.', createdAt: hoursAgo(1.5) },
      { id: 'r2', author: 'ChalkDust42', body: 'Same thing happened to me last year. You are not the problem.', createdAt: hoursAgo(1) },
    ],
  },
  {
    id: 'p2', groupId: 'g2', author: 'RedPenRetired', title: 'Small win: I said no',
    body: 'Was asked to cover a third club this semester. I said I was at capacity. Nothing bad happened.',
    createdAt: hoursAgo(9), upvotes: 131, replies: [],
  },
  {
    id: 'p3', groupId: 'g3', author: 'HallPassHero', title: 'Chair thrown again today',
    body: 'Third time this month. I cleared the room, followed the plan, wrote the report. I am fine and also not fine. Does the adrenaline ever stop following you home?',
    createdAt: hoursAgo(4), upvotes: 67,
    replies: [{ id: 'r3', author: 'FourthPeriod', body: 'It took me months. What helped was ten slow breaths in the car before I drove home. It sounds too small to work, but it did.', createdAt: hoursAgo(3) }],
  },
  {
    id: 'p4', groupId: 'g4', author: 'LastBellLisa', title: 'Twelve years in and I updated my resume',
    body: 'I love my kids. I do not love what this job has done to my health. I feel like a traitor for even looking.',
    createdAt: hoursAgo(6), upvotes: 212,
    replies: [{ id: 'r4', author: 'TiredGlobe', body: 'Looking is not leaving. You are allowed to know your options.', createdAt: hoursAgo(5) }],
  },
  {
    id: 'p5', groupId: 'g6', author: 'ChalkDust42', title: 'It is 7pm Sunday and my chest is tight',
    body: 'Lesson plans are done. Nothing is actually wrong. My body just does this every week now.',
    createdAt: hoursAgo(20), upvotes: 189,
    replies: [{ id: 'r5', author: 'QuietStapler', body: 'Every week here too. I started doing the Sunday reset exercise in the app and it takes the edge off.', createdAt: hoursAgo(19) }],
  },
  {
    id: 'p6', groupId: 'g1', author: 'NewRoom204', title: 'Cried in the supply closet. Is this normal?',
    body: 'First year. Observed lesson went badly and I held it together until the kids left.',
    createdAt: hoursAgo(12), upvotes: 95,
    replies: [{ id: 'r6', author: 'RedPenRetired', body: 'Completely normal. Year one is the hardest one. It gets better and so do you.', createdAt: hoursAgo(11) }],
  },
  {
    id: 'p7', groupId: 'g5', author: 'IEPandCoffee', title: '31 IEPs due before break',
    body: 'I have stopped pretending I will finish them during planning. Anyone else doing paperwork at the kitchen table at 10pm?',
    createdAt: hoursAgo(15), upvotes: 74, replies: [],
  },
];

export type Exercise = {
  id: string;
  title: string;
  situation: string;
  minutes: number;
  icon: string;
  tint: string;
  intro: string;
  kind: 'breath' | 'steps';
  // breath: seconds for inhale, hold, exhale, hold
  pattern?: [number, number, number, number];
  rounds?: number;
  // steps: prompts shown one at a time
  steps?: { text: string; seconds: number }[];
};

export const exercises: Exercise[] = [
  {
    id: 'e1', title: 'Between-periods reset', situation: 'You have four minutes before the next class walks in',
    minutes: 1, icon: 'timer-outline', tint: '#E3EFE9', kind: 'breath', pattern: [4, 0, 6, 0], rounds: 6,
    intro: 'A longer exhale tells your body the last class is over. Six slow breaths, standing at your door.',
  },
  {
    id: 'e2', title: 'Before first bell', situation: 'You are in the parking lot and do not want to go in',
    minutes: 2, icon: 'sunny-outline', tint: '#FCF1D2', kind: 'breath', pattern: [4, 4, 4, 4], rounds: 8,
    intro: 'Box breathing: in, hold, out, hold, four seconds each. It steadies you before the day starts.',
  },
  {
    id: 'e3', title: 'After a hard class', situation: 'A lesson fell apart or a student blew up',
    minutes: 3, icon: 'thunderstorm-outline', tint: '#FBE6E0', kind: 'steps',
    intro: 'Let the adrenaline settle before the next thing. This walks you through it.',
    steps: [
      { text: 'Put both feet flat on the floor. Notice the chair holding you.', seconds: 20 },
      { text: 'Breathe in through your nose. Top it up with a second short sip of air. Let it all out slowly.', seconds: 30 },
      { text: 'Do that double breath twice more, at your own pace.', seconds: 30 },
      { text: 'Name what happened in one plain sentence. No blame, just what happened.', seconds: 30 },
      { text: 'Name one thing you handled well in that room. There is always one.', seconds: 30 },
      { text: 'That class is over. Unclench your jaw, drop your shoulders, and take one more slow breath.', seconds: 25 },
    ],
  },
  {
    id: 'e4', title: 'Parent email dread', situation: 'There is a message in your inbox you do not want to open',
    minutes: 3, icon: 'mail-unread-outline', tint: '#DCE9F5', kind: 'steps',
    intro: 'Get steady first, then read it once, then decide when to reply.',
    steps: [
      { text: 'Look around and find five things you can see. Name them silently.', seconds: 25 },
      { text: 'Find four things you can touch. Press your fingertips against one of them.', seconds: 25 },
      { text: 'Listen for three sounds, near or far.', seconds: 20 },
      { text: 'Remind yourself: an email is words on a screen. You do not have to answer it now.', seconds: 25 },
      { text: 'Decide when you will reply. Tomorrow during planning is a complete answer.', seconds: 25 },
      { text: 'One slow breath in, and a longer one out. Open it when you are ready.', seconds: 20 },
    ],
  },
  {
    id: 'e5', title: 'After an admin meeting', situation: 'You walked out with your stomach in a knot',
    minutes: 2, icon: 'business-outline', tint: '#E9E3F5', kind: 'breath', pattern: [4, 2, 7, 0], rounds: 8,
    intro: 'Slow, long exhales bring your heart rate down so you can think about what was actually said.',
  },
  {
    id: 'e6', title: 'Sunday night reset', situation: 'The week has not started and you are already dreading it',
    minutes: 4, icon: 'moon-outline', tint: '#F3D6E2', kind: 'steps',
    intro: 'Sunday dread is your body rehearsing Monday. This brings you back to tonight.',
    steps: [
      { text: 'Sit somewhere that is not where you grade. Let your hands rest.', seconds: 25 },
      { text: 'Breathe in for four, out for six. Keep that going.', seconds: 40 },
      { text: 'Picture Monday morning. Pick the one thing that worries you most.', seconds: 30 },
      { text: 'Ask: what is the smallest thing that would make that part easier? Just one.', seconds: 35 },
      { text: 'Now picture one moment this week you are looking forward to, however small.', seconds: 30 },
      { text: 'Monday is tomorrow. Tonight is still yours. Breathe out slowly.', seconds: 30 },
    ],
  },
];

export const exerciseById = (id: string) => exercises.find((e) => e.id === id);

// Onboarding quiz
export const GOALS = [
  { id: 'burnout', label: 'I am burned out and need help', emoji: '🪫' },
  { id: 'toxic', label: 'My school is a hard place to work', emoji: '🏫' },
  { id: 'stress', label: 'Handle classroom stress better', emoji: '🌪️' },
  { id: 'switchoff', label: 'Stop taking work home in my head', emoji: '🌙' },
  { id: 'decide', label: 'Decide whether to stay in teaching', emoji: '🧭' },
  { id: 'talk', label: 'I just need someone to talk to', emoji: '💬' },
];

export const ROLES = ['Elementary', 'Middle school', 'High school', 'Special education', 'Support staff or other'];
export const YEARS = ['This is my first year', '2 to 5 years', '6 to 15 years', 'More than 15 years'];
export const STRESSORS = [
  'Student behavior', 'Workload and grading', 'Admin pressure', 'Parents',
  'Staff conflict', 'Pay', 'Sunday dread', 'No time for myself',
];
export const STATEMENTS = [
  { text: 'I feel emotionally drained by the end of the school day', note: 'Most teachers who join say the same. It is the job, not a flaw in you.' },
  { text: 'I dread going in to work in the morning', note: 'Dread is information. It is worth listening to.' },
  { text: 'I have trouble switching off after school', note: 'Your brain is still on duty. That can be retrained.' },
  { text: 'I have thought about leaving teaching', note: 'Thinking about it does not make you a bad teacher.' },
];
export const FREQUENCY = ['Almost never', 'Sometimes', 'Often', 'Almost always'];
export const FREE_TIMES = [
  { id: 'before', label: 'Before school', range: [6 * 60, 8 * 60] },
  { id: 'planning', label: 'Planning period', range: [9 * 60, 11 * 60 + 30] },
  { id: 'lunch', label: 'Lunch', range: [11 * 60 + 30, 13 * 60] },
  { id: 'after', label: 'Right after school', range: [15 * 60, 17 * 60 + 30] },
  { id: 'evening', label: 'Evenings', range: [18 * 60, 21 * 60] },
] as const;

export function burnoutBand(answers: number[]) {
  const total = answers.reduce((a, b) => a + (b ?? 0), 0);
  const max = STATEMENTS.length * 3;
  const pct = max ? total / max : 0;
  if (pct >= 0.67) return { key: 'high', label: 'Running on empty', pct, blurb: 'Your answers describe someone who has been giving more than they have for a long time.' };
  if (pct >= 0.34) return { key: 'mid', label: 'Running low', pct, blurb: 'You are still showing up, and it is costing you more than it should.' };
  return { key: 'low', label: 'Holding steady', pct, blurb: 'You are coping. A little support now keeps it that way.' };
}

export const goalSpecialty: Record<string, string> = {
  burnout: 'Burnout', toxic: 'Workplace toxicity', stress: 'Classroom stress',
  switchoff: 'Boundaries', decide: 'Career decisions', talk: 'Burnout',
};
export const goalGroup: Record<string, string> = {
  burnout: 'g6', toxic: 'g2', stress: 'g3', switchoff: 'g6', decide: 'g4', talk: 'g1',
};
export const goalExercise: Record<string, string> = {
  burnout: 'e1', toxic: 'e5', stress: 'e3', switchoff: 'e6', decide: 'e6', talk: 'e2',
};

export const MOODS = [
  { v: 1, label: 'Awful', emoji: '😣', tint: '#F6D9CF' },
  { v: 2, label: 'Rough', emoji: '😕', tint: '#FBE7B4' },
  { v: 3, label: 'Okay', emoji: '😐', tint: '#ECE7DD' },
  { v: 4, label: 'Good', emoji: '🙂', tint: '#D9EBDD' },
  { v: 5, label: 'Great', emoji: '😄', tint: '#C5E3D2' },
];
export const MOOD_TAGS = ['Students', 'Workload', 'Admin', 'Parents', 'Colleagues', 'Sleep', 'Home', 'A good lesson'];

export type Hotline = { name: string; detail: string; action: string; label: string };
// Verify every number with a clinical lead before launch.
export const HOTLINES_BY_COUNTRY: Record<string, { flag: string; name: string; lines: Hotline[] }> = {
  US: {
    flag: '🇺🇸', name: 'United States',
    lines: [
      { name: '988 Suicide & Crisis Lifeline', detail: 'Call or text, 24/7', action: 'tel:988', label: 'Call 988' },
      { name: 'Crisis Text Line', detail: 'Text HOME to 741741, 24/7', action: 'sms:741741', label: 'Text' },
      { name: 'Emergency services', detail: 'If you or someone else is in immediate danger', action: 'tel:911', label: 'Call 911' },
      { name: 'SAMHSA National Helpline', detail: 'Treatment referral and information, 24/7', action: 'tel:18006624357', label: 'Call' },
      { name: 'Domestic Violence Hotline', detail: '1-800-799-7233, 24/7', action: 'tel:18007997233', label: 'Call' },
    ],
  },
  CA: {
    flag: '🇨🇦', name: 'Canada',
    lines: [
      { name: '9-8-8 Suicide Crisis Helpline', detail: 'Call or text, 24/7, English or French', action: 'tel:988', label: 'Call 988' },
      { name: 'Emergency services', detail: 'If you or someone else is in immediate danger', action: 'tel:911', label: 'Call 911' },
    ],
  },
  GB: {
    flag: '🇬🇧', name: 'United Kingdom',
    lines: [
      { name: 'Samaritans', detail: 'Call 116 123, free, 24/7', action: 'tel:116123', label: 'Call' },
      { name: 'Shout', detail: 'Text SHOUT to 85258, 24/7', action: 'sms:85258', label: 'Text' },
      { name: 'Emergency services', detail: 'If you or someone else is in immediate danger', action: 'tel:999', label: 'Call 999' },
    ],
  },
  AU: {
    flag: '🇦🇺', name: 'Australia',
    lines: [
      { name: 'Lifeline', detail: 'Call 13 11 14, 24/7', action: 'tel:131114', label: 'Call' },
      { name: 'Beyond Blue', detail: 'Call 1300 22 4636, 24/7', action: 'tel:1300224636', label: 'Call' },
      { name: 'Emergency services', detail: 'If you or someone else is in immediate danger', action: 'tel:000', label: 'Call 000' },
    ],
  },
  IE: {
    flag: '🇮🇪', name: 'Ireland',
    lines: [
      { name: 'Samaritans', detail: 'Call 116 123, free, 24/7', action: 'tel:116123', label: 'Call' },
      { name: 'Text About It', detail: 'Text HELLO to 50808, 24/7', action: 'sms:50808', label: 'Text' },
      { name: 'Emergency services', detail: 'If you or someone else is in immediate danger', action: 'tel:112', label: 'Call 112' },
    ],
  },
};

export const REPORT_REASONS = [
  'Someone may be in danger',
  'Names a student, colleague or school',
  'Harassment or bullying',
  'Spam or selling something',
  'Something else',
];

export const CANCEL_REASONS = [
  'Too expensive right now',
  'Could not find a time that worked',
  'Did not click with my therapist',
  'I am feeling better',
  'School year is ending',
  'Something else',
];

const ADJ = ['Quiet', 'Tired', 'Steady', 'Patient', 'Brave', 'Gentle', 'Sturdy', 'Kind'];
const NOUN = ['Stapler', 'Globe', 'Whiteboard', 'Lanyard', 'Bookshelf', 'Clipboard', 'HallPass', 'Pencil'];
export function randomHandle() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUN[Math.floor(Math.random() * NOUN.length)];
  return `${a}${n}${Math.floor(10 + Math.random() * 89)}`;
}

// Figures quoted in onboarding. From the product brief; cite a source before launch.
export const STATS = [
  { value: '44%', label: 'of teachers report high daily stress' },
  { value: '76%', label: 'say their mental health is declining' },
];

export const APPROACHES = [
  { name: 'Cognitive behavioral therapy', note: 'Change the thoughts that keep the stress going' },
  { name: 'Acceptance and commitment therapy', note: 'Act on what matters, even on hard days' },
  { name: 'Paced breathing', note: 'Slow exhales calm the body in minutes' },
];

export const COMMITMENTS = [
  'Taking 15 minutes for myself when I need it',
  'Leaving school at school, at least some nights',
  'Asking for help before I am running on empty',
];

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
export const seedChat: Record<string, { id: string; author: string; body: string; createdAt: string }[]> = {
  g2: [
    { id: 'c1', author: 'QuietStapler', body: 'Anyone else get the "we are a family here" speech at the staff meeting today?', createdAt: minsAgo(34) },
    { id: 'c2', author: 'RedPenRetired', body: 'Every August. Families do not write each other up.', createdAt: minsAgo(31) },
    { id: 'c3', author: 'ChalkDust42', body: 'I needed that laugh. Thank you.', createdAt: minsAgo(12) },
  ],
  g6: [
    { id: 'c4', author: 'FourthPeriod', body: 'Sunday check-in. How is everyone holding up?', createdAt: minsAgo(50) },
    { id: 'c5', author: 'LastBellLisa', body: 'Laundry done, plans done, stomach in knots anyway.', createdAt: minsAgo(41) },
  ],
};
