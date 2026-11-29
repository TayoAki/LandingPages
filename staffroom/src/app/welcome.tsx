import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { PRICE_MONTHLY, SESSION_MINUTES } from '@/lib/config';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, H1, IconBadge, P, Screen } from '@/lib/ui';

// Flow 1, step 1: welcome.
export default function Welcome() {
  const hasAccount = useStore((s) => !!s.account);
  const points = [
    { icon: 'videocam-outline', title: `${SESSION_MINUTES}-minute video sessions`, body: 'Same-day, with licensed therapists who specialize in educator burnout.', tint: c.primarySoft },
    { icon: 'people-outline', title: 'Anonymous teacher groups', body: 'Say the thing you cannot say in the staff room.', tint: c.accentSoft },
    { icon: 'leaf-outline', title: 'Tools for the actual school day', body: 'Two-minute resets for between periods and Sunday night.', tint: c.sunSoft },
  ] as const;
  return (
    <Screen
      footer={
        <>
          <Button label="Get started" onPress={() => router.push('/quiz')} />
          <Button label={hasAccount ? 'Log in' : 'I already have an account'} kind="ghost" onPress={() => router.push('/login')} />
        </>
      }>
      <View style={{ gap: 6, marginTop: 24 }}>
        <Text style={{ fontSize: 30, fontWeight: '800', color: c.primary, letterSpacing: -0.5 }}>staffroom</Text>
        <H1 style={{ fontSize: 34, lineHeight: 40, marginTop: 20 }}>Support that fits inside a planning period.</H1>
        <P dim style={{ marginTop: 6 }}>
          Therapy built for teachers. ${PRICE_MONTHLY} a month, no waiting list.
        </P>
      </View>
      <View style={{ gap: 12, marginTop: 12 }}>
        {points.map((p) => (
          <View key={p.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: c.surface, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: c.line }}>
            <IconBadge icon={p.icon} tint={p.tint} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{p.title}</Text>
              <P small dim style={{ marginTop: 2 }}>{p.body}</P>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}
