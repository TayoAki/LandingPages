import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Mug } from '@/lib/art';
import { INCLUDED_SESSIONS } from '@/lib/config';
import { sessionsLeft, useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { longDate } from '@/lib/time';
import { Button, H1, P, Row, Screen, Sheet } from '@/lib/ui';

// Flow 17 hub: one plain settings list under a membership card.
export default function Profile() {
  const account = useStore((s) => s.account);
  const sub = useStore((s) => s.sub);
  const handle = useStore((s) => s.handle);
  const quiz = useStore((s) => s.quiz);
  const sessions = useStore((s) => s.sessions);
  const signOut = useStore((s) => s.signOut);
  const companion = useStore((s) => s.companion);
  const memories = useStore((s) => s.memories.length);
  const [confirm, setConfirm] = useState(false);
  if (!account) return null;

  const left = sessionsLeft(sessions);
  const status =
    sub.status === 'canceled' && sub.endsAt
      ? `Access until ${longDate(sub.endsAt)}`
      : sub.renewsAt
        ? `${sub.status === 'trial' ? 'Free trial. First charge' : 'Renews'} ${longDate(sub.renewsAt)}`
        : '';

  return (
    <Screen>
      <View style={{ marginTop: 8 }}>
        <H1>{account.name}</H1>
        <P small dim>
          {account.email}
          {quiz.role ? ` · ${quiz.role}` : ''}
        </P>
      </View>

      <View style={{ backgroundColor: c.primary, borderRadius: radius.lg, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: '#fff', fontSize: 19, fontWeight: '700' }}>
            {left} of {INCLUDED_SESSIONS} sessions left
          </Text>
          <Text style={{ color: '#CFE3D9', fontSize: 14, lineHeight: 19 }}>{status}</Text>
        </View>
        <Mug size={84} tint={companion?.color === '#1F5C4A' || !companion ? '#2F7A63' : companion.color} mood="happy" />
      </View>

      <View>
        <Row icon="cafe-outline" label={companion ? `${companion.name}, your companion` : 'Your companion'} detail={`${memories} ${memories === 1 ? 'memory' : 'memories'}`} onPress={() => router.push('/companion')} />
        <Row icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} />
        <Row icon="card-outline" label="Manage subscription" onPress={() => router.push('/subscription')} />
        <Row icon="lock-closed-outline" label="Privacy and data" detail={handle ? `Posting in groups as ${handle}` : undefined} onPress={() => router.push('/privacy')} />
        <Row icon="stats-chart-outline" label="Mood history" onPress={() => router.push('/mood')} />
        <Row icon="medkit-outline" label="Crisis help" detail="Hotlines open 24/7" onPress={() => router.push('/crisis')} />
        <Row icon="log-out-outline" label="Log out" last onPress={() => setConfirm(true)} />
      </View>

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Log out?">
        <P dim>Your sessions, groups and check-ins stay saved to your account.</P>
        <Button label="Log out" onPress={() => { setConfirm(false); signOut(); router.replace('/welcome'); }} />
        <Button kind="secondary" label="Stay logged in" onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}
