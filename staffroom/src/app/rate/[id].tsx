import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { therapistById } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { Avatar, Button, Card, Chip, Chips, CrisisBanner, Field, H1, IconBadge, P, Screen } from '@/lib/ui';

const GOOD = ['Felt heard', 'Practical advice', 'Understood teaching', 'Good use of 15 minutes', 'Easy to talk to'];
const BAD = ['Felt rushed', 'Did not get teaching', 'Too generic', 'Connection problems', 'Not the right fit'];
const WORDS = ['', 'Not good', 'Could be better', 'It was okay', 'Good', 'Really helpful'];

// Flow 9: rate the session, then prompt for the next one.
export default function Rate() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const rate = useStore((s) => s.rateSession);
  const [stars, setStars] = useState(session?.rating ?? 0);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  const t = session ? therapistById(session.therapistId) : undefined;
  if (!session || !t) return null;
  const first = t.name.split(' ')[0];
  const home = () => router.dismissTo('/(tabs)');

  if (done) {
    const low = stars <= 2;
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
          <IconBadge icon="heart" size={64} tint={c.accentSoft} color={c.accent} />
          <H1 style={{ textAlign: 'center' }}>{low ? 'Thank you for telling us' : 'Thank you'}</H1>
          <P dim style={{ textAlign: 'center' }}>
            {low
              ? 'Not every therapist is the right fit, and that is not on you. A different match often makes all the difference.'
              : `Showing up for yourself is the hard part. Most teachers feel the biggest shift when they see the same therapist again within two weeks.`}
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

  const options = stars >= 4 ? GOOD : BAD;

  return (
    <Screen
      close
      onBack={home}
      footer={
        <Button
          label="Send feedback"
          disabled={!stars}
          onPress={() => { rate(session.id, stars, tags, note.trim()); setDone(true); }}
        />
      }>
      <View style={{ alignItems: 'center', gap: 10, marginTop: 8 }}>
        <Avatar name={t.name} size={72} />
        <H1 style={{ textAlign: 'center' }}>How was your session with {first}?</H1>
        <P small dim style={{ textAlign: 'center' }}>Your rating is private. {first} sees feedback only in summary, never with your name.</P>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`} accessibilityState={{ selected: stars === n }} hitSlop={4} onPress={() => { setStars(n); setTags([]); }}>
            <Ionicons name={n <= stars ? 'star' : 'star-outline'} size={44} color={n <= stars ? c.sun : c.faint} />
          </Pressable>
        ))}
      </View>
      {stars ? (
        <>
          <P style={{ textAlign: 'center', fontWeight: '700' }}>{WORDS[stars]}</P>
          <View style={{ gap: 10 }}>
            <P style={{ fontWeight: '700' }}>{stars >= 4 ? 'What worked?' : 'What got in the way?'}</P>
            <Chips>
              {options.map((o) => (
                <Chip key={o} label={o} active={tags.includes(o)} onPress={() => setTags(tags.includes(o) ? tags.filter((x) => x !== o) : [...tags, o])} />
              ))}
            </Chips>
          </View>
          <Field multiline value={note} onChangeText={setNote} placeholder="Anything to add? (optional)" accessibilityLabel="Anything to add" />
        </>
      ) : null}
    </Screen>
  );
}
