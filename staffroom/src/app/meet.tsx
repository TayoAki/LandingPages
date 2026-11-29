import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';

import { Mug } from '@/lib/art';
import { COLORS, NAME_IDEAS, VIBES, seedMemories } from '@/lib/companion';
import { Companion, hasAccess, useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, Chip, Chips, Field, H1, Notice, Option, P, Screen } from '@/lib/ui';

// Meet your companion: the character the whole app is built around.
// Step 1 is the reveal, step 2 makes it yours (name, color, personality).
export default function Meet() {
  const account = useStore((s) => s.account);
  const quiz = useStore((s) => s.quiz);
  const sub = useStore((s) => s.sub);
  const existing = useStore((s) => s.companion);
  const { setCompanion, addMemory } = useStore.getState();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(existing?.color ?? COLORS[0]);
  const [vibe, setVibe] = useState<Companion['vibe']>(existing?.vibe ?? 'gentle');
  const [bob] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -10, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(bob, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);

  const clean = name.trim();
  const finish = () => {
    setCompanion({ name: clean, color, vibe });
    if (!existing) seedMemories(quiz).forEach(addMemory);
    router.replace(hasAccess(sub) ? '/' : '/plan');
  };

  const hero = (size: number) => (
    <View style={{ alignItems: 'center', backgroundColor: '#E4F3EC', borderRadius: radius.lg, paddingVertical: 20 }}>
      <Animated.View style={{ transform: [{ translateY: bob }] }}>
        <Mug size={size} tint={color} mood={step === 0 ? 'wave' : 'happy'} />
      </Animated.View>
    </View>
  );

  if (step === 0) {
    return (
      <Screen footer={<Button label="Say hello" onPress={() => setStep(1)} />}>
        <View style={{ gap: 8, marginTop: 12 }}>
          <H1>{account?.name ? `${account.name}, someone wants to meet you` : 'Someone wants to meet you'}</H1>
          <P dim>This is your companion. It lives in the app, remembers what you tell it, and is around at 6 AM, between periods and on Sunday night.</P>
        </View>
        {hero(190)}
        <Notice icon="information-circle-outline">
          Your companion is an AI. It is not a therapist and does not replace one. When you need a person, it helps you book a licensed therapist, often the same day.
        </Notice>
      </Screen>
    );
  }

  return (
    <Screen back onBack={() => setStep(0)} footer={<Button label={clean ? `Meet ${clean}` : 'Choose a name'} disabled={clean.length < 2} onPress={finish} />}>
      <H1>Make it yours</H1>
      {hero(130)}
      <View style={{ gap: 8 }}>
        <Field label="Name" value={name} onChangeText={setName} maxLength={16} autoCapitalize="words" placeholder="What will you call it?" />
        <Chips>
          {NAME_IDEAS.map((n) => <Chip key={n} small label={n} active={clean === n} onPress={() => setName(n)} />)}
        </Chips>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: c.ink }}>Color</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {COLORS.map((col, i) => (
            <Pressable key={col} accessibilityRole="button" accessibilityLabel={`Color ${i + 1}`} accessibilityState={{ selected: color === col }} onPress={() => setColor(col)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: col, borderWidth: 4, borderColor: color === col ? c.ink : 'transparent' }} />
          ))}
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: c.ink }}>How should it talk to you?</Text>
        {VIBES.map((v) => <Option key={v.id} label={`${v.label}. ${v.blurb}`} selected={vibe === v.id} onPress={() => setVibe(v.id)} />)}
      </View>
    </Screen>
  );
}
