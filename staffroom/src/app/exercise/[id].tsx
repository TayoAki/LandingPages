import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';

import { exerciseById } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, Empty, H1, IconBadge, IconName, P, ProgressBar, Screen, goBack } from '@/lib/ui';

type Phase = { label: string; seconds: number; to: number };

// Flow 13: intro -> guided player -> finish and rate.
export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = exerciseById(id);
  const logExercise = useStore((s) => s.logExercise);
  const [stageState, setStage] = useState<'intro' | 'run' | 'done'>('intro');
  const [paused, setPaused] = useState(false);
  // index: phase (breath) or step (steps). tick: seconds elapsed inside it.
  const [pos, setPos] = useState({ index: 0, tick: 0 });
  const [helped, setHelped] = useState<string | undefined>();
  const [scale] = useState(() => new Animated.Value(0.6));

  const phases: Phase[] = useMemo(() => {
    if (!e || e.kind !== 'breath' || !e.pattern) return [];
    const [inn, hold1, out, hold2] = e.pattern;
    const one: Phase[] = [
      { label: 'Breathe in', seconds: inn, to: 1 },
      { label: 'Hold', seconds: hold1, to: 1 },
      { label: 'Breathe out', seconds: out, to: 0.6 },
      { label: 'Hold', seconds: hold2, to: 0.6 },
    ].filter((p) => p.seconds > 0);
    return Array.from({ length: e.rounds ?? 6 }, () => one).flat();
  }, [e]);

  const durations: number[] = useMemo(
    () => (!e ? [] : e.kind === 'breath' ? phases.map((p) => p.seconds) : (e.steps ?? []).map((s) => s.seconds)),
    [e, phases]
  );
  const total = durations.length;
  const { index, tick } = pos;
  const currentSeconds = durations[index] ?? 0;
  // Running past the last phase means the exercise is finished.
  const stage = stageState === 'run' && index >= total ? 'done' : stageState;

  // One-second clock driving both exercise kinds.
  useEffect(() => {
    if (stage !== 'run' || paused) return;
    const timer = setInterval(
      () => setPos((p) => (p.tick + 1 >= (durations[p.index] ?? 0) ? { index: p.index + 1, tick: 0 } : { index: p.index, tick: p.tick + 1 })),
      1000
    );
    return () => clearInterval(timer);
  }, [stage, paused, durations]);

  // Grow and shrink the circle with each breath phase.
  useEffect(() => {
    if (stage !== 'run' || !e || e.kind !== 'breath' || paused) return;
    const p = phases[index];
    if (!p) return;
    const anim = Animated.timing(scale, {
      toValue: p.to, duration: Math.max(0, p.seconds - tick) * 1000, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web',
    });
    anim.start();
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, stage, paused]);

  if (!e) {
    return (
      <Screen back>
        <Empty icon="leaf-outline" title="Exercise not found" body="Try another one from Tools." />
      </Screen>
    );
  }

  const start = () => { setPos({ index: 0, tick: 0 }); setPaused(false); scale.setValue(0.6); setHelped(undefined); setStage('run'); };

  if (stage === 'intro') {
    return (
      <Screen back footer={<Button icon="play" label={`Begin · ${e.minutes} min`} onPress={start} />}>
        <View style={{ gap: 12, marginTop: 8 }}>
          <IconBadge icon={e.icon as IconName} tint={e.tint} size={64} />
          <H1>{e.title}</H1>
          <P dim>{e.situation}.</P>
        </View>
        <View style={{ backgroundColor: e.tint, borderRadius: radius.md, padding: 16, gap: 6 }}>
          <P style={{ fontWeight: '700' }}>How it works</P>
          <P style={{ fontSize: 15 }}>{e.intro}</P>
        </View>
        <P small dim>You can do this standing at your classroom door. No headphones needed, there is no audio.</P>
      </Screen>
    );
  }

  if (stage === 'done') {
    return (
      <Screen
        close
        footer={
          <>
            <Button label="Finish" onPress={() => { logExercise(e.id, helped); goBack(); }} />
            <Button kind="ghost" label="Go again" onPress={start} />
          </>
        }>
        <View style={{ alignItems: 'center', gap: 12, marginTop: 32 }}>
          <IconBadge icon="checkmark" size={64} tint={c.primary} color="#fff" />
          <H1 style={{ textAlign: 'center' }}>Done</H1>
          <P dim style={{ textAlign: 'center' }}>That was {e.minutes} {e.minutes === 1 ? 'minute' : 'minutes'} just for you.</P>
        </View>
        <View style={{ gap: 12, marginTop: 12 }}>
          <P style={{ textAlign: 'center', fontWeight: '700' }}>Did that help?</P>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {['No', 'A little', 'Yes'].map((o) => (
              <Pressable
                key={o}
                accessibilityRole="button"
                accessibilityState={{ selected: helped === o }}
                onPress={() => setHelped(o)}
                style={{ flex: 1, minHeight: 64, borderRadius: radius.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: helped === o ? c.primary : c.line, backgroundColor: helped === o ? c.primarySoft : c.surface }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{o}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        {helped === 'No' ? (
          <View style={{ backgroundColor: c.sunSoft, borderRadius: radius.md, padding: 16, gap: 10 }}>
            <P style={{ fontSize: 15 }}>Some days a breathing exercise is not enough. Talking to someone might be.</P>
            <Button small kind="secondary" label="See who is free today" onPress={() => { logExercise(e.id, helped); router.replace('/(tabs)/therapy'); }} />
          </View>
        ) : null}
      </Screen>
    );
  }

  const remaining = Math.max(0, currentSeconds - tick);

  return (
    <Screen
      close
      scroll={false}
      title={e.title}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button kind="secondary" icon={paused ? 'play' : 'pause'} label={paused ? 'Resume' : 'Pause'} style={{ flex: 1 }} onPress={() => setPaused(!paused)} />
          <Button kind="secondary" label="Finish early" style={{ flex: 1 }} onPress={() => setStage('done')} />
        </View>
      }>
      <ProgressBar value={(index + tick / Math.max(1, currentSeconds)) / Math.max(1, total)} />
      {e.kind === 'breath' ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 }}>
          <View style={{ width: 260, height: 260, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, borderWidth: 2, borderColor: c.line }} />
            <Animated.View style={{ width: 250, height: 250, borderRadius: 125, backgroundColor: e.tint, transform: [{ scale }] }} />
            <Text style={{ position: 'absolute', fontSize: 44, fontWeight: '700', color: c.ink, fontVariant: ['tabular-nums'] }}>{remaining || ''}</Text>
          </View>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 26, fontWeight: '700', color: c.ink }}>{paused ? 'Paused' : phases[index]?.label}</Text>
          <P dim>
            Breath {Math.min(e.rounds ?? 1, Math.floor(index / Math.max(1, phases.length / (e.rounds ?? 1))) + 1)} of {e.rounds}
          </P>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', gap: 24 }}>
          <P dim>
            Step {index + 1} of {total}
          </P>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 26, lineHeight: 35, fontWeight: '600', color: c.ink }}>{e.steps?.[index]?.text}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <P dim style={{ fontVariant: ['tabular-nums'] }}>{paused ? 'Paused' : `${remaining}s`}</P>
            <Button small kind="ghost" label={index + 1 >= total ? 'Finish' : 'Next'} onPress={() => (index + 1 >= total ? setStage('done') : setPos({ index: index + 1, tick: 0 }))} />
          </View>
        </View>
      )}
    </Screen>
  );
}
