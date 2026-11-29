import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { goalGroup, groups } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { Card, CrisisBanner, H1, H2, IconBadge, IconName, Notice, P, Screen } from '@/lib/ui';

// Flow 10, step 1: browse groups.
export default function Groups() {
  const joined = useStore((s) => s.joined);
  const handle = useStore((s) => s.handle);
  const goal = useStore((s) => s.quiz.goal);
  const suggested = goalGroup[goal ?? 'burnout'];
  const mine = groups.filter((g) => joined.includes(g.id));
  const rest = groups.filter((g) => !joined.includes(g.id)).sort((a, b) => (a.id === suggested ? -1 : b.id === suggested ? 1 : 0));

  const card = (g: (typeof groups)[number], isMine: boolean) => (
    <Card key={g.id} onPress={() => router.push(`/group/${g.id}`)}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconBadge icon={g.icon as IconName} tint={g.tint} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{g.name}</Text>
          <P small dim>{g.blurb}</P>
          <P small dim>
            {g.members.toLocaleString()} teachers{!isMine && g.id === suggested ? ' · Suggested for you' : ''}
          </P>
        </View>
      </View>
    </Card>
  );

  return (
    <Screen>
      <View style={{ marginTop: 8, gap: 4 }}>
        <H1>Groups</H1>
        <P dim>{handle ? `You post as ${handle}` : 'Anonymous by default. No real names, no school names.'}</P>
      </View>
      {mine.length ? (
        <View style={{ gap: 10 }}>
          <H2>Your groups</H2>
          {mine.map((g) => card(g, true))}
        </View>
      ) : (
        <Notice icon="eye-off-outline" tint={c.primarySoft}>
          You pick a made-up name the first time you join. Nobody here, including moderators, sees your real name or email.
        </Notice>
      )}
      {rest.length ? (
        <View style={{ gap: 10 }}>
          <H2>{mine.length ? 'More groups' : 'Find your people'}</H2>
          {rest.map((g) => card(g, false))}
        </View>
      ) : null}
      <CrisisBanner />
    </Screen>
  );
}
