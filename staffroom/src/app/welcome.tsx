import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Mug } from '@/lib/art';
import { PRICE_MONTHLY, SESSION_MINUTES } from '@/lib/config';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, H1, IconBadge, P, Screen } from '@/lib/ui';

// Flow 1, step 1: welcome.
export default function Welcome() {
  const hasAccount = useStore((s) => !!s.account);
  const points = [
    { icon: 'chatbubble-ellipses-outline', title: 'A companion who is always around', body: 'An AI that listens, remembers and never judges.', tint: c.sky },
    { icon: 'videocam-outline', title: `${SESSION_MINUTES}-minute video sessions`, body: 'Same-day, with licensed therapists who know teaching.', tint: c.primarySoft },
    { icon: 'people-outline', title: 'Anonymous teacher groups', body: 'Say the thing you cannot say in the staff room.', tint: c.accentSoft },
  ] as const;
  return (
    <Screen
      footer={
        <>
          <Button label="Get started" onPress={() => router.push('/quiz')} />
          <Button label={hasAccount ? 'Log in' : 'I already have an account'} kind="ghost" onPress={() => router.push('/login')} />
        </>
      }>
      <View style={{ backgroundColor: c.primarySoft, borderRadius: radius.lg, alignItems: 'center', paddingTop: 20, paddingBottom: 12, marginTop: 4, gap: 4 }}>
        <Mug size={132} mood="wave" />
        <Text style={{ fontSize: 28, fontWeight: '800', color: c.primary, letterSpacing: -0.5 }}>staffroom</Text>
      </View>
      <View style={{ gap: 6 }}>
        <H1 style={{ fontSize: 31, lineHeight: 37 }}>Support that fits inside a planning period.</H1>
        <P dim>
          Therapy built for teachers. ${PRICE_MONTHLY} a month, no waiting list.
        </P>
      </View>
      <View style={{ gap: 10 }}>
        {points.map((p) => (
          <View key={p.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <IconBadge icon={p.icon} tint={p.tint} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: c.ink }}>{p.title}</Text>
              <P small dim>{p.body}</P>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}
