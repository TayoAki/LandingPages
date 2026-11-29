import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ExerciseCard } from '@/lib/blocks';
import { exercises } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { startOfDay } from '@/lib/time';
import { Card, H1, H2, IconBadge, P, Screen } from '@/lib/ui';

// Flow 13, step 1: pick an exercise by classroom situation. Also the door to Flow 14.
export default function Tools() {
  const moods = useStore((s) => s.moods);
  const log = useStore((s) => s.exerciseLog);
  const checkedIn = moods.some((m) => new Date(m.at) >= startOfDay(new Date()));
  const [weekAgo] = useState(() => Date.now() - 7 * 86_400_000);
  const thisWeek = log.filter((l) => +new Date(l.at) > weekAgo).length;

  return (
    <Screen>
      <View style={{ marginTop: 8, gap: 4 }}>
        <H1>Tools</H1>
        <P dim>Short resets for the moments school throws at you.</P>
      </View>

      <Card tint={c.sunSoft} onPress={() => router.push(checkedIn ? '/mood' : '/checkin')}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <IconBadge icon={checkedIn ? 'stats-chart-outline' : 'happy-outline'} tint="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{checkedIn ? 'Your week' : 'Daily check-in'}</Text>
            <P small dim>{checkedIn ? 'See how your mood has moved.' : 'Thirty seconds. Notice how today is going.'}</P>
          </View>
        </View>
      </Card>

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <H2>What is happening right now?</H2>
          {thisWeek ? <P small dim>{thisWeek} this week</P> : null}
        </View>
        {exercises.map((e) => <ExerciseCard key={e.id} e={e} />)}
      </View>
    </Screen>
  );
}
