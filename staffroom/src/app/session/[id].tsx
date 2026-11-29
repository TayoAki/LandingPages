import { Portrait } from '@/lib/art';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { canJoin } from '@/lib/blocks';
import { FREE_CANCEL_HOURS, SESSION_MINUTES } from '@/lib/config';
import { therapistById } from '@/lib/data';
import { canCancelFree, useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { dayLabel, timeLabel } from '@/lib/time';
import { Button, Card, CrisisBanner, Empty, H1, Label, Notice, P, Row, Screen } from '@/lib/ui';

// Session detail. Hub for flows 7 (move or cancel), 8 (join) and 9 (rate).
export default function SessionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const t = session ? therapistById(session.therapistId) : undefined;
  if (!session || !t) {
    return (
      <Screen back>
        <Empty icon="calendar-outline" title="Session not found" body="It may have been removed." />
      </Screen>
    );
  }
  const upcoming = session.status === 'upcoming';
  const free = canCancelFree(session.start);
  const statusText = { upcoming: 'Upcoming', completed: 'Completed', canceled: session.lateCancel ? 'Canceled late' : 'Canceled' }[session.status];

  return (
    <Screen
      back
      title="Session"
      footer={
        upcoming ? (
          <Button
            icon="videocam"
            label={canJoin(session.start) ? 'Join session' : 'Join opens 5 minutes before'}
            disabled={!canJoin(session.start)}
            onPress={() => router.push(`/call/${session.id}`)}
          />
        ) : session.status === 'completed' && !session.rating ? (
          <Button label="Rate this session" onPress={() => router.push(`/rate/${session.id}`)} />
        ) : (
          <Button label={`Book again with ${t.name.split(' ')[0]}`} onPress={() => router.push(`/therapist/${t.id}`)} />
        )
      }>
      <View style={{ alignItems: 'center', gap: 8, marginTop: 4 }}>
        <Portrait id={t.id} size={80} />
        <Label>{statusText}</Label>
        <H1 style={{ textAlign: 'center', fontSize: 24, lineHeight: 30 }}>
          {SESSION_MINUTES} minutes with {t.name}
        </H1>
        <P dim>
          {dayLabel(session.start)}, {timeLabel(session.start)}
        </P>
      </View>

      {session.focus ? (
        <Card>
          <Label>You wanted to talk about</Label>
          <P>{session.focus}</P>
        </Card>
      ) : null}

      {upcoming ? (
        <>
          <Card>
            <Row icon="swap-horizontal-outline" label="Move to another time" onPress={() => router.push({ pathname: '/reschedule', params: { id: session.id } })} />
            <Row icon="close-circle-outline" label="Cancel session" danger last onPress={() => router.push({ pathname: '/cancel-session', params: { id: session.id } })} />
          </Card>
          <Notice icon={free ? 'time-outline' : 'alert-circle-outline'} tint={free ? c.primarySoft : c.sunSoft}>
            {free
              ? `Free to move or cancel until ${FREE_CANCEL_HOURS} hours before the start.`
              : `This session starts in under ${FREE_CANCEL_HOURS} hours. You can still move it for free, but canceling now uses the session.`}
          </Notice>
        </>
      ) : null}

      {session.rating ? (
        <Card>
          <Label>Your rating</Label>
          <Text style={{ fontSize: 22, color: c.sun }}>{'★'.repeat(session.rating)}<Text style={{ color: c.line }}>{'★'.repeat(5 - session.rating)}</Text></Text>
          {session.ratingNote ? <P dim>{session.ratingNote}</P> : null}
        </Card>
      ) : null}

      <CrisisBanner />
    </Screen>
  );
}
