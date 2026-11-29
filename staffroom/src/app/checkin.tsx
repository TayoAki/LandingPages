import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ExerciseCard } from '@/lib/blocks';
import { MOODS, MOOD_TAGS, exercises } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, Chip, Chips, CrisisBanner, Field, H1, P, Screen, goBack } from '@/lib/ui';

const ENERGY = ['Empty', 'Low', 'Okay', 'Good', 'Full'];

// Flow 14: daily check-in. Mood, energy, what shaped the day, then a suggestion.
export default function Checkin() {
  const params = useLocalSearchParams<{ mood?: string }>();
  const addMood = useStore((s) => s.addMood);
  const [mood, setMood] = useState<number | undefined>(params.mood ? Number(params.mood) : undefined);
  const [energy, setEnergy] = useState<number | undefined>();
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  if (saved && mood) {
    const low = mood <= 2;
    const suggestion = low ? exercises.find((e) => e.id === 'e3')! : exercises.find((e) => e.id === 'e1')!;
    return (
      <Screen
        close
        footer={
          <>
            <Button label="See your week" onPress={() => router.replace('/mood')} />
            <Button kind="ghost" label="Done" onPress={goBack} />
          </>
        }>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 20 }}>
          <Text style={{ fontSize: 56 }}>{MOODS[mood - 1].emoji}</Text>
          <H1 style={{ textAlign: 'center' }}>{low ? 'That sounds like a hard one' : mood === 3 ? 'Noted' : 'Glad to hear it'}</H1>
          <P dim style={{ textAlign: 'center' }}>
            {low
              ? 'Thank you for being honest about it. You do not have to push through alone.'
              : 'Checking in each day shows you what moves your mood over a school week.'}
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

  const scale = (labels: string[], value: number | undefined, onPick: (n: number) => void) => (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {labels.map((l, i) => {
        const on = value === i + 1;
        return (
          <Pressable
            key={l}
            accessibilityRole="button"
            accessibilityLabel={l}
            accessibilityState={{ selected: on }}
            onPress={() => onPick(i + 1)}
            style={{ flex: 1, paddingVertical: 12, borderRadius: radius.sm, alignItems: 'center', backgroundColor: on ? c.primary : c.surface, borderWidth: 1.5, borderColor: on ? c.primary : c.line }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: on ? '#fff' : c.ink }}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <Screen
      close
      title="Check-in"
      footer={
        <Button
          label="Save check-in"
          disabled={!mood || !energy}
          onPress={() => { addMood({ mood: mood!, energy: energy!, tags, note: note.trim() || undefined }); setSaved(true); }}
        />
      }>
      <H1>How is today going?</H1>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {MOODS.map((m) => {
          const on = mood === m.v;
          return (
            <Pressable key={m.v} accessibilityRole="button" accessibilityLabel={m.label} accessibilityState={{ selected: on }} onPress={() => setMood(m.v)} style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: m.tint, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: on ? c.primary : 'transparent' }}>
                <Text style={{ fontSize: 28 }}>{m.emoji}</Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: on ? '800' : '600', color: on ? c.primary : c.sub }}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: 10 }}>
        <P style={{ fontWeight: '700' }}>How much do you have left in the tank?</P>
        {scale(ENERGY, energy, setEnergy)}
      </View>

      <View style={{ gap: 10 }}>
        <P style={{ fontWeight: '700' }}>What shaped today? (optional)</P>
        <Chips>
          {MOOD_TAGS.map((t) => <Chip key={t} label={t} active={tags.includes(t)} onPress={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} />)}
        </Chips>
      </View>

      <Field multiline value={note} onChangeText={setNote} placeholder="A sentence about today, just for you. (optional)" accessibilityLabel="Note" style={{ minHeight: 84 }} />
    </Screen>
  );
}
