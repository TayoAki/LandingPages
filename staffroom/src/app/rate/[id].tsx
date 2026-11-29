import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Portrait, Sunrise } from '@/lib/art';
import { therapistById } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { Button, Card, Chip, Chips, CrisisBanner, Field, H1, P, Screen } from '@/lib/ui';

const FACES = [
  { v: 1, emoji: '😭', label: 'Bad' },
  { v: 2, emoji: '😟', label: 'Not great' },
  { v: 3, emoji: '😐', label: 'Okay' },
  { v: 4, emoji: '🙂', label: 'Good' },
  { v: 5, emoji: '🤩', label: 'Great' },
];
const GOOD = ['Felt heard', 'Practical advice', 'Understood teaching', 'Good use of 15 minutes', 'Easy to talk to'];
const BAD = ['Felt rushed', 'Did not get teaching', 'Too generic', 'Connection problems', 'Not the right fit'];

// Flow 9: three short steps. Pick a face, optionally say more, then the next action.
export default function Rate() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const rate = useStore((s) => s.rateSession);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [score, setScore] = useState(session?.rating ?? 0);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const t = session ? therapistById(session.therapistId) : undefined;
  if (!session || !t) return null;
  const first = t.name.split(' ')[0];
  const home = () => router.dismissTo('/(tabs)');
  const save = () => { rate(session.id, score, tags, note.trim()); setStep(2); };
  const low = score <= 2;

  if (step === 0) {
    return (
      <Screen close onBack={home} footer={<Button label="Done" disabled={!score} onPress={() => setStep(1)} />}>
        <View style={{ alignItems: 'center', gap: 12, marginTop: 16 }}>
          <Portrait id={t.id} size={88} />
          <H1 style={{ textAlign: 'center' }}>How was your session?</H1>
          <P small dim style={{ textAlign: 'center' }}>Private. {first} sees feedback only in summary, never with your name.</P>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
          {FACES.map((f) => {
            const on = score === f.v;
            return (
              <Pressable key={f.v} accessibilityRole="button" accessibilityLabel={f.label} accessibilityState={{ selected: on }} onPress={() => { setScore(f.v); setTags([]); }} style={{ alignItems: 'center', gap: 6, opacity: score && !on ? 0.45 : 1 }}>
                <Text style={{ fontSize: on ? 52 : 44 }}>{f.emoji}</Text>
                <Text style={{ fontSize: 12, fontWeight: on ? '800' : '600', color: on ? c.primary : c.sub }}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Screen>
    );
  }

  if (step === 1) {
    const options = score >= 4 ? GOOD : BAD;
    return (
      <Screen
        back
        onBack={() => setStep(0)}
        footer={
          <>
            <Button label="Save" onPress={save} />
            <Button kind="ghost" small label="Skip" onPress={save} />
          </>
        }>
        <H1>Do you have anything to add?</H1>
        <View style={{ gap: 10 }}>
          <P style={{ fontWeight: '700' }}>{score >= 4 ? 'What worked?' : 'What got in the way?'}</P>
          <Chips>
            {options.map((o) => (
              <Chip key={o} label={o} active={tags.includes(o)} onPress={() => setTags(tags.includes(o) ? tags.filter((x) => x !== o) : [...tags, o])} />
            ))}
          </Chips>
        </View>
        <Field multiline value={note} onChangeText={setNote} placeholder="In your own words (optional)" accessibilityLabel="Anything to add" />
      </Screen>
    );
  }

  return (
    <Screen
      close
      onBack={home}
      footer={
        <>
          <Button
            label={low ? 'Find a different therapist' : `Book your next session with ${first}`}
            onPress={() => { home(); router.push(low ? '/(tabs)/therapy' : `/therapist/${t.id}`); }}
          />
          <Button kind="ghost" label="Not now" onPress={home} />
        </>
      }>
      <View style={{ alignItems: 'center', gap: 12, marginTop: 24 }}>
        <Sunrise size={210} />
        <H1 style={{ textAlign: 'center' }}>{low ? 'Thank you for telling us' : 'Thank you for that'}</H1>
        <P dim style={{ textAlign: 'center' }}>
          {low
            ? 'Not every therapist is the right fit, and that is not on you. A different match often makes all the difference.'
            : 'Showing up for yourself is the hard part. Seeing the same therapist again within two weeks tends to help most.'}
        </P>
      </View>
      <Card tint={c.primarySoft}>
        <P style={{ fontWeight: '700' }}>Something for right now</P>
        <P small dim>A session can stir things up. A two-minute reset helps before you head back.</P>
        <Button small kind="secondary" label="Open Tools" onPress={() => { home(); router.push('/(tabs)/tools'); }} />
      </Card>
      <CrisisBanner />
    </Screen>
  );
}
