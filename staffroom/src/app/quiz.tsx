import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { SignaturePad, Tangle, Together } from '@/lib/art';
import { Scale010 } from '@/lib/blocks';
import { APPROACHES, COMMITMENTS, FREE_TIMES, FREQUENCY, GOALS, ROLES, STATEMENTS, STATS, STRESSORS, YEARS } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, H1, Notice, Option, P, Screen, goBack } from '@/lib/ui';

type Step =
  | { kind: 'goal' } | { kind: 'role' } | { kind: 'years' } | { kind: 'stressors' } | { kind: 'proof' }
  | { kind: 'statement'; i: number } | { kind: 'stress' } | { kind: 'evidence' } | { kind: 'times' } | { kind: 'commit' };

const STEPS: Step[] = [
  { kind: 'goal' }, { kind: 'role' }, { kind: 'years' }, { kind: 'stressors' }, { kind: 'proof' },
  ...STATEMENTS.map((_, i) => ({ kind: 'statement', i }) as Step),
  { kind: 'stress' }, { kind: 'evidence' }, { kind: 'times' }, { kind: 'commit' },
];

// Flow 1, step 2: the burnout check. One question per screen, with a few pauses
// between questions (you are not alone, how this works, a commitment to yourself).
// The statements are a self-check, not a clinical instrument.
export default function Quiz() {
  const quiz = useStore((s) => s.quiz);
  const setQuiz = useStore((s) => s.setQuiz);
  const [n, setN] = useState(0);
  const [signed, setSigned] = useState(false);
  const step = STEPS[n];

  const toggle = (key: 'stressors' | 'freeTimes', v: string) => {
    const cur = quiz[key];
    setQuiz({ [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  const next = () => {
    if (n + 1 < STEPS.length) return setN(n + 1);
    setQuiz({ committed: true });
    router.push('/signup');
  };

  let title = '';
  let hint: string | undefined;
  let body: React.ReactNode = null;
  let ready = true;
  let cta = 'Continue';
  let skip = false;

  switch (step.kind) {
    case 'goal':
      title = 'What brings you here?';
      ready = !!quiz.goal;
      body = GOALS.map((g) => <Option key={g.id} label={g.label} emoji={g.emoji} selected={quiz.goal === g.id} onPress={() => setQuiz({ goal: g.id })} />);
      break;
    case 'role':
      title = 'What do you teach?';
      hint = 'We use this to match you with therapists and groups who know your setting.';
      ready = !!quiz.role;
      body = ROLES.map((r) => <Option key={r} label={r} selected={quiz.role === r} onPress={() => setQuiz({ role: r })} />);
      break;
    case 'years':
      title = 'How long have you been teaching?';
      ready = !!quiz.years;
      body = YEARS.map((r) => <Option key={r} label={r} selected={quiz.years === r} onPress={() => setQuiz({ years: r })} />);
      break;
    case 'stressors':
      title = 'What is wearing you down most?';
      hint = 'Choose as many as apply.';
      ready = quiz.stressors.length > 0;
      skip = true;
      body = STRESSORS.map((r) => <Option key={r} multi label={r} selected={quiz.stressors.includes(r)} onPress={() => toggle('stressors', r)} />);
      break;
    case 'proof':
      title = 'You are far from the only one';
      body = (
        <View style={{ gap: 16, alignItems: 'center' }}>
          <Together width={300} />
          <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
            {STATS.map((s) => (
              <View key={s.value} style={{ flex: 1, backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, padding: 14, gap: 2 }}>
                <Text style={{ fontSize: 34, fontWeight: '800', color: c.primary, letterSpacing: -1 }}>{s.value}</Text>
                <P small dim>{s.label}</P>
              </View>
            ))}
          </View>
          <P dim style={{ textAlign: 'center' }}>What you are feeling is a normal response to an abnormal workload. It is not a personal failing.</P>
        </View>
      );
      break;
    case 'statement': {
      const st = STATEMENTS[step.i];
      const picked = quiz.answers[step.i];
      title = st.text;
      hint = 'How often is this true for you?';
      ready = picked !== undefined && picked !== null;
      body = FREQUENCY.map((f, v) => (
        <View key={f} style={{ gap: 10 }}>
          <Option
            label={f}
            selected={picked === v}
            onPress={() => {
              const answers = [...quiz.answers];
              answers[step.i] = v;
              setQuiz({ answers });
            }}
          />
          {picked === v && v >= 2 ? <Notice icon="heart-outline">{st.note}</Notice> : null}
        </View>
      ));
      break;
    }
    case 'stress':
      title = 'How stressed do you feel on a typical school day?';
      ready = quiz.stress !== undefined;
      body = (
        <View style={{ alignItems: 'center', gap: 12 }}>
          <Tangle value={quiz.stress ?? 0} size={210} />
          <Text style={{ fontSize: 40, fontWeight: '800', color: c.ink }}>{quiz.stress ?? '–'}</Text>
          <View style={{ alignSelf: 'stretch' }}>
            <Scale010 value={quiz.stress} onChange={(v) => setQuiz({ stress: v })} />
          </View>
        </View>
      );
      break;
    case 'evidence':
      title = 'Built on methods that are shown to work';
      hint = 'Every therapist here is licensed and uses evidence-based approaches.';
      body = APPROACHES.map((a) => (
        <View key={a.name} style={{ backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Ionicons name="ribbon-outline" size={26} color={c.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{a.name}</Text>
            <P small dim>{a.note}</P>
          </View>
        </View>
      ));
      break;
    case 'times':
      title = 'When could you take 15 minutes?';
      hint = 'We will put sessions at these times first. Choose as many as apply.';
      ready = quiz.freeTimes.length > 0;
      body = FREE_TIMES.map((f) => <Option key={f.id} multi label={f.label} selected={quiz.freeTimes.includes(f.id)} onPress={() => toggle('freeTimes', f.id)} />);
      break;
    case 'commit':
      title = 'A promise to yourself';
      hint = 'From today, I commit to:';
      ready = signed;
      cta = 'I commit to myself';
      body = (
        <>
          <View style={{ gap: 10 }}>
            {COMMITMENTS.map((t) => (
              <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <Ionicons name="checkmark" size={20} color={c.primary} />
                <P style={{ flex: 1 }}>{t}</P>
              </View>
            ))}
          </View>
          <P small dim>Sign with your finger</P>
          <SignaturePad onChange={setSigned} />
          <P small dim style={{ textAlign: 'center' }}>Your signature is not saved or sent anywhere.</P>
        </>
      );
      break;
  }

  return (
    <Screen
      back
      onBack={() => (n === 0 ? goBack() : setN(n - 1))}
      progress={(n + 1) / STEPS.length}
      scroll={step.kind !== 'commit'}
      footer={
        <>
          <Button label={cta} disabled={!ready} onPress={next} />
          {skip ? <Button kind="ghost" small label="Skip for now" onPress={next} /> : null}
        </>
      }>
      <View style={{ gap: 8, marginTop: 8 }}>
        <H1>{title}</H1>
        {hint ? <P dim>{hint}</P> : null}
      </View>
      <View style={{ gap: 10 }}>{body}</View>
    </Screen>
  );
}
