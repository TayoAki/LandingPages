import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { CANCEL_REASONS } from '@/lib/data';
import { upcomingSessions, useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { longDate } from '@/lib/time';
import { Button, CrisisBanner, H1, IconBadge, Notice, Option, P, Screen } from '@/lib/ui';

// Flow 16, step 2: cancel. One screen to say why, one confirmation.
export default function CancelSubscription() {
  const sub = useStore((s) => s.sub);
  const sessions = useStore((s) => s.sessions);
  const cancelSub = useStore((s) => s.cancelSub);
  const [reason, setReason] = useState<string | undefined>();
  const [done, setDone] = useState(false);
  const end = sub.endsAt ?? sub.renewsAt;
  const upcoming = upcomingSessions(sessions).filter((s) => !end || new Date(s.start) > new Date(end));

  if (done) {
    return (
      <Screen close onBack={() => router.dismissTo('/(tabs)/profile')} footer={<Button label="Done" onPress={() => router.dismissTo('/(tabs)/profile')} />}>
        <View style={{ alignItems: 'center', gap: 12, marginTop: 24 }}>
          <IconBadge icon="checkmark" size={64} tint={c.primary} color="#fff" />
          <H1 style={{ textAlign: 'center' }}>Your subscription is canceled</H1>
          <P dim style={{ textAlign: 'center' }}>
            You will not be charged again. Everything stays available until {end ? longDate(end) : 'the end of your period'}.
          </P>
        </View>
        <Notice icon="heart-outline" tint={c.primarySoft}>
          You can come back whenever you need to. Your therapist match and check-in history are kept for 12 months.
        </Notice>
        <CrisisBanner />
      </Screen>
    );
  }

  return (
    <Screen
      back
      title="Cancel subscription"
      footer={
        <>
          <Button kind="danger" label="Cancel subscription" disabled={!reason} onPress={() => { cancelSub(reason!); setDone(true); }} />
          <Button kind="ghost" label="Keep my subscription" onPress={() => router.back()} />
        </>
      }>
      <View style={{ gap: 6 }}>
        <H1>Before you go</H1>
        <P dim>You keep access until {end ? longDate(end) : 'the end of your period'}. Tell us why, so we can do better for other teachers.</P>
      </View>
      {upcoming.length ? (
        <Notice icon="calendar-outline">
          You have {upcoming.length} {upcoming.length === 1 ? 'session' : 'sessions'} booked after that date. {upcoming.length === 1 ? 'It' : 'They'} will be canceled automatically.
        </Notice>
      ) : null}
      <View style={{ gap: 10 }}>
        {CANCEL_REASONS.map((r) => <Option key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />)}
      </View>
      {reason === CANCEL_REASONS[2] ? (
        <Notice icon="people-outline" tint={c.primarySoft}>A different therapist is often a better fit. You can switch anytime from the Therapy tab at no cost.</Notice>
      ) : null}
    </Screen>
  );
}
