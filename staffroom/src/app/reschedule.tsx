import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DayStrip, SlotGrid } from '@/lib/blocks';
import { therapistById } from '@/lib/data';
import { upcomingSessions, useStore } from '@/lib/store';
import { fitsFreeTime, slotsFor, timeLabel, whenLabel } from '@/lib/time';
import { Button, Card, H1, P, Screen } from '@/lib/ui';

// Flow 7a: move a session to another time with the same therapist.
export default function Reschedule() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const all = useStore((s) => s.sessions);
  const freeTimes = useStore((s) => s.quiz.freeTimes);
  const reschedule = useStore((s) => s.rescheduleSession);
  const [offset, setOffset] = useState(0);
  const [slot, setSlot] = useState<string | undefined>();
  const t = session ? therapistById(session.therapistId) : undefined;
  if (!session || !t) return null;

  const taken = upcomingSessions(all).map((s) => s.start);
  const slots = slotsFor(t.id, offset, taken);

  return (
    <Screen
      back
      title="Move session"
      footer={
        <>
          <Button
            label={slot ? `Move to ${timeLabel(slot)}` : 'Choose a new time'}
            disabled={!slot}
            onPress={() => { reschedule(session.id, slot!); router.back(); }}
          />
          <Button kind="dangerGhost" label="Cancel instead" onPress={() => router.replace({ pathname: '/cancel-session', params: { id: session.id } })} />
        </>
      }>
      <View style={{ gap: 6 }}>
        <H1>Pick a new time</H1>
        <P dim>
          Currently {whenLabel(session.start).toLowerCase()} with {t.name}.
        </P>
      </View>
      <DayStrip offset={offset} onChange={(n) => { setOffset(n); setSlot(undefined); }} />
      {slots.length ? (
        <SlotGrid slots={slots} selected={slot} onSelect={setSlot} highlight={(d) => fitsFreeTime(d, freeTimes)} />
      ) : (
        <Card><P dim>No openings that day. Try another one.</P></Card>
      )}
    </Screen>
  );
}
