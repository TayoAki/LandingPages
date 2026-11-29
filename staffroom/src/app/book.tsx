import { Portrait } from '@/lib/art';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EXTRA_SESSION_PRICE, FREE_CANCEL_HOURS, INCLUDED_SESSIONS, SESSION_MINUTES } from '@/lib/config';
import { therapistById } from '@/lib/data';
import { sessionsLeft, useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { dayLabel, timeLabel } from '@/lib/time';
import { Button, Card, Chip, Chips, Field, H1, IconName, Notice, P, Screen } from '@/lib/ui';

const TOPICS = ['A hard day', 'Burnout', 'Admin or colleagues', 'A student situation', 'Whether to stay', 'Not sure yet'];

// Flow 6, step 2: review and confirm.
export default function Book() {
  const { therapistId, start } = useLocalSearchParams<{ therapistId: string; start: string }>();
  const t = therapistById(therapistId);
  const sessions = useStore((s) => s.sessions);
  const bookSession = useStore((s) => s.bookSession);
  const [topic, setTopic] = useState<string | undefined>();
  const [note, setNote] = useState('');
  const left = sessionsLeft(sessions);
  if (!t || !start) return null;

  const end = new Date(new Date(start).getTime() + SESSION_MINUTES * 60_000);
  const line = (icon: IconName, text: string) => (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Ionicons name={icon} size={20} color={c.sub} />
      <P style={{ flex: 1 }}>{text}</P>
    </View>
  );

  const confirm = () => {
    const focus = [topic, note.trim()].filter(Boolean).join(': ') || undefined;
    const id = bookSession(t.id, start, focus);
    router.dismissTo('/(tabs)/therapy');
    router.push({ pathname: '/booked', params: { id } });
  };

  return (
    <Screen
      back
      title="Review"
      footer={
        <>
          <Button label={left > 0 ? 'Confirm session' : `Confirm and pay $${EXTRA_SESSION_PRICE}`} onPress={confirm} />
          <P small dim style={{ textAlign: 'center' }}>
            By confirming, you commit to attending. Free to cancel or move up to {FREE_CANCEL_HOURS} hours before.
          </P>
        </>
      }>
      <H1>Your session</H1>
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Portrait id={t.id} />
          <View>
            <P style={{ fontWeight: '700' }}>{t.name}</P>
            <P small dim>{t.credential}</P>
          </View>
        </View>
        {line('calendar-outline', `${dayLabel(start)}, ${timeLabel(start)} to ${timeLabel(end)}`)}
        {line('videocam-outline', `${SESSION_MINUTES}-minute video call, in this app`)}
        {line('ticket-outline', left > 0 ? `Uses 1 of your ${left} remaining ${left === 1 ? 'session' : 'sessions'} this month` : `Extra session, $${EXTRA_SESSION_PRICE}`)}
      </Card>

      {left <= 0 ? (
        <Notice icon="card-outline">
          You have used your {INCLUDED_SESSIONS} included sessions this month. This one is charged to your subscription payment method.
        </Notice>
      ) : null}

      <View style={{ gap: 10 }}>
        <P style={{ fontWeight: '700' }}>What would you like to talk about? (optional)</P>
        <Chips>
          {TOPICS.map((x) => <Chip key={x} label={x} active={topic === x} onPress={() => setTopic(topic === x ? undefined : x)} />)}
        </Chips>
        <Field
          multiline
          value={note}
          onChangeText={setNote}
          placeholder={`Anything ${t.name.split(' ')[0]} should know beforehand, so the 15 minutes go to what matters.`}
          accessibilityLabel="Note for your therapist"
        />
        <P small dim>Only your therapist sees this.</P>
      </View>
    </Screen>
  );
}
