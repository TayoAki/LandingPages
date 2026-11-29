import { Portrait } from '@/lib/art';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ExerciseCard, SessionCard } from '@/lib/blocks';
import { INCLUDED_SESSIONS, SESSION_MINUTES } from '@/lib/config';
import { MOODS, exercises, goalSpecialty, groupById, therapists } from '@/lib/data';
import { sessionsLeft, upcomingSessions, useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { dayLabel, nextSlot, startOfDay, timeLabel } from '@/lib/time';
import { Button, Card, CrisisBanner, H1, H2, IconBadge, IconName, P, Screen } from '@/lib/ui';

// Home. Entry points into flows 6, 8, 10, 13, 14 and 15.
export default function Today() {
  const name = useStore((s) => s.account?.name ?? '');
  const sessions = useStore((s) => s.sessions);
  const moods = useStore((s) => s.moods);
  const quiz = useStore((s) => s.quiz);
  const joined = useStore((s) => s.joined);
  const upcoming = upcomingSessions(sessions);
  const unrated = sessions.find((s) => s.status === 'completed' && !s.rating);
  const checkedIn = moods.some((m) => new Date(m.at) >= startOfDay(new Date()));
  const left = sessionsLeft(sessions);

  const spec = goalSpecialty[quiz.goal ?? 'burnout'];
  const match = therapists.find((t) => t.specialties.includes(spec)) ?? therapists[0];
  const slot = nextSlot(match.id);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <Screen>
      <View style={{ marginTop: 8 }}>
        <P dim>{greeting}</P>
        <H1>{name}</H1>
      </View>

      {upcoming[0] ? (
        <SessionCard session={upcoming[0]} />
      ) : (
        <Card style={{ borderRadius: radius.lg, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Portrait id={match.id} />
            <View style={{ flex: 1 }}>
              <H2>Talk to someone {slot && dayLabel(slot) === 'Today' ? 'today' : 'soon'}</H2>
              <P small dim>
                {match.name} has {SESSION_MINUTES} minutes {slot ? `${dayLabel(slot).toLowerCase()} at ${timeLabel(slot)}` : 'this week'}.
              </P>
            </View>
          </View>
          <Button label="Book a session" icon="calendar-outline" onPress={() => router.push(`/therapist/${match.id}`)} />
          <P small dim style={{ textAlign: 'center' }}>
            {left} of {INCLUDED_SESSIONS} sessions left this month
          </P>
        </Card>
      )}

      {unrated ? (
        <Card tint={c.sunSoft} onPress={() => router.push(`/rate/${unrated.id}`)}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <IconBadge icon="star-outline" tint="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>How was your last session?</Text>
              <P small dim>It takes ten seconds and helps us match you better.</P>
            </View>
          </View>
        </Card>
      ) : null}

      <Card>
        <H2>{checkedIn ? 'You checked in today' : 'How is today going?'}</H2>
        {checkedIn ? (
          <Button small kind="secondary" label="See your week" onPress={() => router.push('/mood')} />
        ) : (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {MOODS.map((m) => (
              <Pressable
                key={m.v}
                accessibilityRole="button"
                accessibilityLabel={m.label}
                onPress={() => router.push({ pathname: '/checkin', params: { mood: String(m.v) } })}
                style={{ alignItems: 'center', gap: 4 }}>
                <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: m.tint, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 26 }}>{m.emoji}</Text>
                </View>
                <Text style={{ fontSize: 12, color: c.sub, fontWeight: '600' }}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Card>

      <View style={{ gap: 10 }}>
        <H2>Need a minute?</H2>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingLeft: 20 }}>
          {exercises.slice(0, 4).map((e) => <ExerciseCard key={e.id} e={e} compact />)}
        </ScrollView>
      </View>

      <View style={{ gap: 10 }}>
        <H2>{joined.length ? 'Your groups' : 'You are not the only one'}</H2>
        {joined.length ? (
          joined.slice(0, 2).map((id) => {
            const g = groupById(id);
            if (!g) return null;
            return (
              <Card key={id} onPress={() => router.push(`/group/${id}`)}>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <IconBadge icon={g.icon as IconName} tint={g.tint} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{g.name}</Text>
                    <P small dim>{g.members.toLocaleString()} teachers</P>
                  </View>
                </View>
              </Card>
            );
          })
        ) : (
          <Card tint={c.accentSoft} onPress={() => router.push('/(tabs)/groups')}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>Anonymous groups for teachers</Text>
            <P small dim>No real names, no school names. Find people dealing with the same thing.</P>
          </Card>
        )}
      </View>

      <CrisisBanner />
    </Screen>
  );
}
