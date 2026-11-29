import { Mug, Portrait } from '@/lib/art';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { SESSION_MINUTES } from '@/lib/config';
import { burnoutBand, exerciseById, goalExercise, goalGroup, goalSpecialty, groupById, therapists } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { nextSlot, whenLabel } from '@/lib/time';
import { Button, Card, Chip, Chips, H1, H2, IconBadge, IconName, Label, P, Screen } from '@/lib/ui';

// Flow 2: personalized plan reveal, shown right before the paywall.
export default function Plan() {
  const quiz = useStore((s) => s.quiz);
  const name = useStore((s) => s.account?.name ?? 'there');
  const [stage, setStage] = useState(0);
  const building = ['Reading your answers', 'Matching therapists who know your setting', 'Finding sessions that fit your day'];

  useEffect(() => {
    if (stage >= building.length) return;
    const t = setTimeout(() => setStage((s) => s + 1), 900);
    return () => clearTimeout(t);
  }, [stage, building.length]);

  if (stage < building.length) {
    return (
      <Screen scroll={false}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 28 }}>
          <View style={{ alignItems: 'center' }}><Mug size={120} mood="calm" /></View>
          <H1 style={{ textAlign: 'center' }}>Building your plan, {name}</H1>
          <View style={{ gap: 14 }}>
            {building.map((b, i) => (
              <View key={b} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', opacity: i > stage ? 0.35 : 1 }}>
                {i < stage ? (
                  <IconBadge icon="checkmark" size={28} tint={c.primary} color="#fff" />
                ) : (
                  <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
                    {i === stage ? <ActivityIndicator color={c.primary} /> : null}
                  </View>
                )}
                <P>{b}</P>
              </View>
            ))}
          </View>
        </View>
      </Screen>
    );
  }

  const band = burnoutBand(quiz.answers);
  const goal = quiz.goal ?? 'burnout';
  const spec = goalSpecialty[goal];
  const therapist = therapists.find((t) => t.specialties.includes(spec)) ?? therapists[0];
  const slot = nextSlot(therapist.id);
  const group = groupById(goalGroup[goal])!;
  const exercise = exerciseById(goalExercise[goal])!;

  const item = (icon: IconName, tint: string, label: string, title: string, body: string) => (
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
      <IconBadge icon={icon} tint={tint} />
      <View style={{ flex: 1, gap: 2 }}>
        <Label>{label}</Label>
        <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{title}</Text>
        <P small dim>{body}</P>
      </View>
    </View>
  );

  return (
    <Screen footer={<Button label="See how to start" onPress={() => router.push('/paywall')} />}>
      <View style={{ gap: 8, marginTop: 12 }}>
        <Label>Your burnout check</Label>
        <H1>{band.label}</H1>
        <P dim>{band.blurb}</P>
      </View>

      <View style={{ gap: 8 }}>
        <View style={{ height: 12, borderRadius: 6, backgroundColor: c.line, overflow: 'hidden', flexDirection: 'row' }}>
          <View style={{ width: `${Math.max(8, Math.round(band.pct * 100))}%`, backgroundColor: band.key === 'high' ? c.accent : band.key === 'mid' ? c.sun : c.primary, borderRadius: 6 }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <P small dim>Steady</P>
          <P small dim>Running low</P>
          <P small dim>Empty</P>
        </View>
        <P small dim>This is a self-check based on your answers. It is not a diagnosis.</P>
      </View>

      {quiz.stressors.length ? (
        <View style={{ gap: 8 }}>
          <Label>What you told us is hardest</Label>
          <Chips>
            {quiz.stressors.map((s) => <Chip key={s} label={s} small />)}
          </Chips>
        </View>
      ) : null}

      <Card style={{ gap: 18, borderRadius: radius.lg }}>
        <H2>Your first two weeks</H2>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
          <Portrait id={therapist.id} size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Label>Talk to someone</Label>
            <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>
              {SESSION_MINUTES} minutes with {therapist.name}, {therapist.credential}
            </Text>
            <P small dim>
              Specializes in {spec.toLowerCase()}
              {therapist.formerTeacher ? ' and used to teach' : ''}. {slot ? `Next opening ${whenLabel(slot).toLowerCase()}.` : ''}
            </P>
          </View>
        </View>
        {item(group.icon as IconName, group.tint, 'Find your people', group.name, `${group.members.toLocaleString()} teachers. ${group.blurb}`)}
        {item(exercise.icon as IconName, exercise.tint, 'Something for today', exercise.title, `${exercise.minutes} min. ${exercise.situation}.`)}
      </Card>
    </Screen>
  );
}
