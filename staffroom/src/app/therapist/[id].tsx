import { Portrait } from '@/lib/art';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { DayStrip, SlotGrid } from '@/lib/blocks';
import { SESSION_MINUTES } from '@/lib/config';
import { therapistById } from '@/lib/data';
import { upcomingSessions, useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { dayLabel, fitsFreeTime, slotsFor, timeLabel } from '@/lib/time';
import { Button, Card, Chip, Chips, CrisisBanner, Empty, H1, H2, Label, P, Screen } from '@/lib/ui';

// Flow 5 (profile) and Flow 6, step 1: pick a day and a 15-minute slot.
export default function TherapistProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = therapistById(id);
  const freeTimes = useStore((s) => s.quiz.freeTimes);
  const taken = upcomingSessions(useStore((s) => s.sessions)).map((s) => s.start);
  const [offset, setOffset] = useState(0);
  const [slot, setSlot] = useState<string | undefined>();
  const [openedAt] = useState(() => Date.now());

  if (!t) {
    return (
      <Screen back>
        <Empty icon="alert-circle-outline" title="Therapist not found" body="They may no longer be taking sessions." />
      </Screen>
    );
  }

  const slots = slotsFor(t.id, offset, taken);
  const anyFit = slots.some((s) => fitsFreeTime(s, freeTimes));

  return (
    <Screen
      back
      title="Book a session"
      footer={
        <Button
          label={slot ? `Continue with ${timeLabel(slot)}` : 'Choose a time'}
          disabled={!slot}
          onPress={() => router.push({ pathname: '/book', params: { therapistId: t.id, start: slot! } })}
        />
      }>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <Portrait id={t.id} size={72} />
        <View style={{ flex: 1, gap: 2 }}>
          <H1 style={{ fontSize: 24, lineHeight: 29 }}>{t.name}</H1>
          <P dim>
            {t.credential} · {t.years} years in practice
          </P>
          {t.formerTeacher ? <Text style={{ fontSize: 13, fontWeight: '700', color: c.primary }}>Former classroom teacher</Text> : null}
        </View>
      </View>
      <Chips>
        {t.specialties.map((s) => <Chip key={s} small label={s} />)}
      </Chips>
      <P>{t.bio}</P>
      <Card tint={c.primarySoft}>
        <Label>How {t.name.split(' ')[0]} works</Label>
        <P style={{ fontSize: 15 }}>{t.approach}</P>
      </Card>
      <P small dim>Speaks {t.languages.join(', ')}. Licensed in {t.licensedIn.join(', ')}. Therapists can only see clients in states where they hold a license.</P>

      <View style={{ gap: 12, marginTop: 4 }}>
        <H2>{SESSION_MINUTES}-minute video session</H2>
        <DayStrip offset={offset} onChange={(n) => { setOffset(n); setSlot(undefined); }} />
        {slots.length ? (
          <>
            <SlotGrid slots={slots} selected={slot} onSelect={setSlot} highlight={(d) => fitsFreeTime(d, freeTimes)} />
            {anyFit ? <P small dim>Highlighted times match when you said you are free.</P> : null}
          </>
        ) : (
          <Card>
            <P dim>
              No openings left {dayLabel(new Date(openedAt + offset * 86_400_000)).toLowerCase()}. Try another day.
            </P>
          </Card>
        )}
      </View>
      <CrisisBanner />
    </Screen>
  );
}
