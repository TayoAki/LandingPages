import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { APP_NAME, INCLUDED_SESSIONS, PRICE_MONTHLY } from '@/lib/config';
import { sessionsLeft, useStore } from '@/lib/store';
import { longDate } from '@/lib/time';
import { Avatar, Button, Card, H1, Label, P, Row, Screen, Sheet } from '@/lib/ui';

// Flow 17 hub: account, subscription, notifications, privacy.
export default function Profile() {
  const account = useStore((s) => s.account);
  const sub = useStore((s) => s.sub);
  const handle = useStore((s) => s.handle);
  const quiz = useStore((s) => s.quiz);
  const sessions = useStore((s) => s.sessions);
  const signOut = useStore((s) => s.signOut);
  const [confirm, setConfirm] = useState(false);
  if (!account) return null;

  const subValue =
    sub.status === 'trial' ? 'Free trial' : sub.status === 'active' ? `$${PRICE_MONTHLY}/month` : sub.status === 'canceled' ? 'Ending' : 'None';
  const subDetail =
    sub.status === 'canceled' && sub.endsAt
      ? `Access until ${longDate(sub.endsAt)}`
      : sub.renewsAt
        ? `${sub.status === 'trial' ? 'First charge' : 'Renews'} ${longDate(sub.renewsAt)}`
        : undefined;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', marginTop: 8 }}>
        <Avatar name={account.name} size={64} />
        <View style={{ flex: 1 }}>
          <H1 style={{ fontSize: 24, lineHeight: 30 }}>{account.name}</H1>
          <P small dim>{account.email}</P>
          {quiz.role ? <P small dim>{quiz.role}</P> : null}
        </View>
      </View>

      <Card>
        <Label>Membership</Label>
        <View>
          <Row icon="card-outline" label={`${APP_NAME} Monthly`} detail={subDetail} value={subValue} onPress={() => router.push('/subscription')} />
          <Row icon="ticket-outline" label="Sessions this month" value={`${sessionsLeft(sessions)} of ${INCLUDED_SESSIONS} left`} last />
        </View>
      </Card>

      <Card>
        <Label>Settings</Label>
        <View>
          <Row icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} />
          <Row icon="lock-closed-outline" label="Privacy and data" detail={handle ? `Posting in groups as ${handle}` : undefined} onPress={() => router.push('/privacy')} />
          <Row icon="stats-chart-outline" label="Mood history" last onPress={() => router.push('/mood')} />
        </View>
      </Card>

      <Card>
        <Label>Support</Label>
        <View>
          <Row icon="medkit-outline" label="Crisis help" detail="Hotlines open 24/7" onPress={() => router.push('/crisis')} />
          <Row icon="log-out-outline" label="Log out" last onPress={() => setConfirm(true)} />
        </View>
      </Card>

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Log out?">
        <P dim>Your sessions, groups and check-ins stay saved to your account.</P>
        <Button label="Log out" onPress={() => { setConfirm(false); signOut(); router.replace('/welcome'); }} />
        <Button kind="secondary" label="Stay logged in" onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}
