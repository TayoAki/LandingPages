import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Mug } from '@/lib/art';
import { MOODS } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { DAY, dayLabel, startOfDay, timeLabel } from '@/lib/time';
import { Button, Card, Chip, Chips, H1, H2, P, Screen } from '@/lib/ui';

// Flow 14, step 2: the week's trend and what tends to drive it.
export default function MoodHistory() {
  const moods = useStore((s) => s.moods);
  const [view, setView] = useState<'week' | 'month'>('week');
  const today = startOfDay(new Date()).getTime();
  const days = Array.from({ length: 7 }, (_, i) => {
    const from = today - (6 - i) * DAY;
    const entries = moods.filter((m) => { const t = +new Date(m.at); return t >= from && t < from + DAY; });
    const last = entries[entries.length - 1];
    return { date: new Date(from), mood: last?.mood, energy: last?.energy };
  });
  const logged = days.filter((d) => d.mood);
  const avg = logged.length ? logged.reduce((a, d) => a + d.mood!, 0) / logged.length : 0;
  const weekMoods = moods.filter((m) => +new Date(m.at) >= today - 6 * DAY);

  const count = (list: typeof moods) => {
    const map: Record<string, number> = {};
    list.forEach((m) => m.tags.forEach((t) => (map[t] = (map[t] ?? 0) + 1)));
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 4);
  };
  const hard = count(weekMoods.filter((m) => m.mood <= 2));
  const good = count(weekMoods.filter((m) => m.mood >= 4));
  const lowDays = logged.filter((d) => d.mood! <= 2).length;
  const BAR = 120;

  // Month calendar: one cell per day, showing that day's last check-in.
  const now = new Date(today);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const lead = (monthStart.getDay() + 6) % 7; // Monday first
  const byDay: Record<number, number> = {};
  moods.forEach((m) => {
    const d = new Date(m.at);
    if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) byDay[d.getDate()] = m.mood;
  });
  const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <Screen back title="Your week" footer={<Button label="Check in now" onPress={() => router.push('/checkin')} />}>
      {moods.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 28 }}>
          <Mug size={120} mood="calm" />
          <H2 style={{ textAlign: 'center' }}>No check-ins yet</H2>
          <P dim style={{ textAlign: 'center' }}>Check in once a day and your week will take shape here.</P>
        </View>
      ) : (
        <>
          <View style={{ gap: 4 }}>
            <H1>{avg ? `Mostly ${MOODS[Math.round(avg) - 1].label.toLowerCase()}` : 'This week'}</H1>
            <P dim>
              {logged.length} of the last 7 days checked in
            </P>
          </View>

          <Chips>
            <Chip label="Week" active={view === 'week'} onPress={() => setView('week')} />
            <Chip label={now.toLocaleDateString('en-US', { month: 'long' })} active={view === 'month'} onPress={() => setView('month')} />
          </Chips>

          {view === 'month' ? (
            <Card>
              <View style={{ flexDirection: 'row' }}>
                {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => (
                  <Text key={d} style={{ flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '700', color: c.faint }}>{d}</Text>
                ))}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {cells.map((day, i) => {
                  const m = day && byDay[day] ? MOODS[byDay[day] - 1] : undefined;
                  const isToday = day === now.getDate();
                  return (
                    <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4, gap: 2 }} accessibilityLabel={day ? `${day}: ${m ? m.label : 'no check-in'}` : undefined}>
                      {day ? (
                        <>
                          <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: m ? m.tint : 'transparent', borderWidth: m ? 0 : 1.5, borderColor: isToday ? c.primary : c.line }}>
                            <Text style={{ fontSize: 17 }}>{m?.emoji ?? ''}</Text>
                          </View>
                          <Text style={{ fontSize: 11, fontWeight: isToday ? '800' : '500', color: isToday ? c.primary : c.sub }}>{day}</Text>
                        </>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </Card>
          ) : (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: BAR + 34 }}>
              {days.map((d, i) => {
                const m = d.mood ? MOODS[d.mood - 1] : undefined;
                return (
                  <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }} accessibilityLabel={`${dayLabel(d.date)}: ${m ? m.label : 'no check-in'}`}>
                    <Text style={{ fontSize: 16, height: 22 }}>{m?.emoji ?? ''}</Text>
                    <View style={{ width: '100%', height: BAR - 22, justifyContent: 'flex-end' }}>
                      <View style={{ height: m ? ((BAR - 22) * m.v) / 5 : 4, borderRadius: 6, backgroundColor: m ? m.tint : c.line }} />
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: i === 6 ? c.primary : c.faint }}>
                      {d.date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>
          )}

          {hard.length || good.length ? (
            <Card>
              <H2>What moves your mood</H2>
              {hard.length ? (
                <View style={{ gap: 6 }}>
                  <P small dim>On the hard days</P>
                  <Chips>{hard.map(([t, n]) => <Chip key={t} small label={`${t} · ${n}`} />)}</Chips>
                </View>
              ) : null}
              {good.length ? (
                <View style={{ gap: 6 }}>
                  <P small dim>On the good days</P>
                  <Chips>{good.map(([t, n]) => <Chip key={t} small label={`${t} · ${n}`} />)}</Chips>
                </View>
              ) : null}
            </Card>
          ) : (
            <P small dim>Add tags when you check in to see what tends to shape your good and hard days.</P>
          )}

          {lowDays >= 3 ? (
            <Card tint={c.sunSoft}>
              <P style={{ fontWeight: '700' }}>{lowDays} hard days this week</P>
              <P small dim>That is a lot to carry. Fifteen minutes with a therapist might help.</P>
              <Button small kind="secondary" label="See who is free today" onPress={() => router.push('/(tabs)/therapy')} />
            </Card>
          ) : null}

          <View style={{ gap: 10 }}>
            <H2>Entries</H2>
            {[...moods].reverse().slice(0, 14).map((m) => (
              <Card key={m.id}>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <Text style={{ fontSize: 28 }}>{MOODS[m.mood - 1].emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: c.ink }}>{MOODS[m.mood - 1].label}</Text>
                    <P small dim>
                      {dayLabel(m.at)}, {timeLabel(m.at)}
                      {m.tags.length ? ` · ${m.tags.join(', ')}` : ''}
                    </P>
                  </View>
                </View>
                {m.note ? <P small dim style={{ fontSize: 14 }}>{m.note}</P> : null}
              </Card>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
