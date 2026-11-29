import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Mug } from '@/lib/art';
import { ExerciseCard } from '@/lib/blocks';
import { MOODS, MOOD_TAGS, exercises } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, Chip, Chips, CrisisBanner, Field, H1, P, Screen, goBack } from '@/lib/ui';

const ENERGY = ['empty', 'low', 'okay', 'good', 'full'];

// Flow 14: daily check-in as a short stepper.
// mood -> energy -> what shaped today -> a line of reflection -> suggestion.
export default function Checkin() {
  const params = useLocalSearchParams<{ mood?: string }>();
  const addMood = useStore((s) => s.addMood);
  const first = useStore((s) => s.moods.length === 0);
  const preset = params.mood ? Number(params.mood) : undefined;
  const [step, setStep] = useState(preset ? 1 : 0);
  const [mood, setMood] = useState<number | undefined>(preset);
  const [energy, setEnergy] = useState(3);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const low = (mood ?? 3) <= 2;

  const save = () => {
    addMood({ mood: mood!, energy, tags, note: note.trim() || undefined });
    setStep(4);
  };

  if (step === 4 && mood) {
    const suggestion = exercises.find((e) => e.id === (low ? 'e3' : 'e1'))!;
    return (
      <Screen
        close
        footer={
          <>
            <Button label="See your week" onPress={() => router.replace('/mood')} />
            <Button kind="ghost" label="Done" onPress={goBack} />
          </>
        }>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 12 }}>
          <Mug size={120} mood={low ? 'calm' : 'happy'} />
          <H1 style={{ textAlign: 'center' }}>{low ? 'That sounds like a hard one' : mood === 3 ? 'Noted' : 'Glad to hear it'}</H1>
          <P dim style={{ textAlign: 'center' }}>
            {low ? 'Thank you for being honest about it. You do not have to push through alone.' : 'Checking in each day shows you what moves your mood over a school week.'}
          </P>
        </View>
        <P style={{ fontWeight: '700' }}>{low ? 'This might take the edge off' : 'For later, if you need it'}</P>
        <ExerciseCard e={suggestion} />
        {low ? (
          <>
            <Button kind="secondary" icon="videocam-outline" label="Talk to a therapist today" onPress={() => router.replace('/(tabs)/therapy')} />
            <CrisisBanner />
          </>
        ) : null}
      </Screen>
    );
  }

  const prompt = low
    ? 'What made today heavy? One sentence is enough.'
    : mood === 3
      ? 'What is one thing you would change about today?'
      : 'What went right today? Name it so you remember it.';

  const titles = [first ? 'Welcome to your first daily check-in' : 'How is today going?', 'How much do you have left in the tank?', 'What shaped today?', prompt];
  const ready = step === 0 ? !!mood : true;
  const next = () => (step === 3 ? save() : setStep(step + 1));

  return (
    <Screen
      close={step === 0 || (step === 1 && !!preset)}
      back={!(step === 0 || (step === 1 && !!preset))}
      onBack={step === 0 || (step === 1 && !!preset) ? undefined : () => setStep(step - 1)}
      progress={(step + 1) / 4}
      scroll={false}
      footer={
        <>
          <Button label={step === 3 ? 'Save check-in' : 'Continue'} disabled={!ready} onPress={next} />
          {step >= 2 ? <Button kind="ghost" small label="Skip" onPress={next} /> : null}
        </>
      }>
      <View style={{ flex: 1, justifyContent: 'center', gap: 28 }}>
        <H1 style={{ textAlign: step === 3 ? 'left' : 'center' }}>{titles[step]}</H1>

        {step === 0 ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {MOODS.map((m) => {
              const on = mood === m.v;
              return (
                <Pressable key={m.v} accessibilityRole="button" accessibilityLabel={m.label} accessibilityState={{ selected: on }} onPress={() => setMood(m.v)} style={{ alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: m.tint, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: on ? c.primary : 'transparent' }}>
                    <Text style={{ fontSize: 29 }}>{m.emoji}</Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: on ? '800' : '600', color: on ? c.primary : c.sub }}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {step === 1 ? (
          <View style={{ gap: 18 }}>
            <Text style={{ fontSize: 22, textAlign: 'center', color: c.ink }}>
              Today I feel <Text style={{ fontWeight: '800' }}>{ENERGY[energy - 1]}</Text>.
            </Text>
            <View style={{ flexDirection: 'row', height: 44, borderRadius: radius.pill, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.line, overflow: 'hidden' }}>
              {ENERGY.map((l, i) => (
                <Pressable key={l} accessibilityRole="button" accessibilityLabel={l} accessibilityState={{ selected: energy === i + 1 }} onPress={() => setEnergy(i + 1)} style={{ flex: 1, backgroundColor: i + 1 <= energy ? c.primary : 'transparent', alignItems: 'flex-end', justifyContent: 'center' }}>
                  {i + 1 === energy ? <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', marginRight: 4 }} /> : null}
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <P small dim>Empty</P>
              <P small dim>Full</P>
            </View>
          </View>
        ) : null}

        {step === 2 ? (
          <Chips>
            {MOOD_TAGS.map((t) => <Chip key={t} label={t} active={tags.includes(t)} onPress={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} />)}
          </Chips>
        ) : null}

        {step === 3 ? (
          <>
            <Field multiline autoFocus value={note} onChangeText={setNote} placeholder="Start writing…" accessibilityLabel="Reflection" style={{ minHeight: 150 }} />
            <P small dim>Only you can read this.</P>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
