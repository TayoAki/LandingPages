import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { FREE_TIMES, FREQUENCY, GOALS, ROLES, STATEMENTS, STRESSORS, YEARS } from '@/lib/data';
import { useStore } from '@/lib/store';
import { Button, H1, Notice, Option, P, Screen, goBack } from '@/lib/ui';

// Flow 1, step 2: the burnout check. One question per screen with a progress bar.
// The four statements are a self-check, not a clinical instrument.
export default function Quiz() {
  const quiz = useStore((s) => s.quiz);
  const setQuiz = useStore((s) => s.setQuiz);
  const [step, setStep] = useState(0);
  const total = 5 + STATEMENTS.length;

  const toggle = (key: 'stressors' | 'freeTimes', v: string) => {
    const cur = quiz[key];
    setQuiz({ [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };

  let title = '';
  let hint: string | undefined;
  let body: React.ReactNode = null;
  let ready = false;

  if (step === 0) {
    title = 'What brings you here?';
    ready = !!quiz.goal;
    body = GOALS.map((g) => (
      <Option key={g.id} label={g.label} emoji={g.emoji} selected={quiz.goal === g.id} onPress={() => setQuiz({ goal: g.id })} />
    ));
  } else if (step === 1) {
    title = 'What do you teach?';
    hint = 'We use this to match you with therapists and groups who know your setting.';
    ready = !!quiz.role;
    body = ROLES.map((r) => <Option key={r} label={r} selected={quiz.role === r} onPress={() => setQuiz({ role: r })} />);
  } else if (step === 2) {
    title = 'How long have you been teaching?';
    ready = !!quiz.years;
    body = YEARS.map((r) => <Option key={r} label={r} selected={quiz.years === r} onPress={() => setQuiz({ years: r })} />);
  } else if (step === 3) {
    title = 'What is wearing you down most?';
    hint = 'Choose as many as apply.';
    ready = quiz.stressors.length > 0;
    body = STRESSORS.map((r) => (
      <Option key={r} multi label={r} selected={quiz.stressors.includes(r)} onPress={() => toggle('stressors', r)} />
    ));
  } else if (step < 4 + STATEMENTS.length) {
    const i = step - 4;
    const st = STATEMENTS[i];
    const picked = quiz.answers[i];
    title = st.text;
    hint = 'How often is this true for you?';
    ready = picked !== undefined && picked !== null;
    body = (
      <>
        {FREQUENCY.map((f, v) => (
          <Option
            key={f}
            label={f}
            selected={picked === v}
            onPress={() => {
              const answers = [...quiz.answers];
              answers[i] = v;
              setQuiz({ answers });
            }}
          />
        ))}
        {picked !== undefined && picked >= 2 ? <Notice icon="heart-outline">{st.note}</Notice> : null}
      </>
    );
  } else {
    title = 'When could you take 15 minutes?';
    hint = 'We will put sessions at these times first. Choose as many as apply.';
    ready = quiz.freeTimes.length > 0;
    body = FREE_TIMES.map((f) => (
      <Option key={f.id} multi label={f.label} selected={quiz.freeTimes.includes(f.id)} onPress={() => toggle('freeTimes', f.id)} />
    ));
  }

  const next = () => (step + 1 < total ? setStep(step + 1) : router.push('/signup'));

  return (
    <Screen
      back
      onBack={() => (step === 0 ? goBack() : setStep(step - 1))}
      progress={(step + 1) / total}
      footer={<Button label="Continue" disabled={!ready} onPress={next} />}>
      <View style={{ gap: 8, marginTop: 8 }}>
        <H1>{title}</H1>
        {hint ? <P dim>{hint}</P> : null}
      </View>
      <View style={{ gap: 10 }}>{body}</View>
    </Screen>
  );
}
