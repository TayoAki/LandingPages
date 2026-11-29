import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mug, Plant, Scene } from '@/lib/art';
import { SessionCard } from '@/lib/blocks';
import { Ctx, getReply, openingLine, todaysIntentions } from '@/lib/companion';
import { INCLUDED_SESSIONS } from '@/lib/config';
import { daysTogether, sessionsLeft, upcomingSessions, useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, CrisisBanner, P, Row, Sheet } from '@/lib/ui';

// Home is the companion. A full-screen scene with the character, the conversation
// floating over it, and everything else one tap away.
export default function Home() {
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const width = Math.min(win.width, 480);
  const account = useStore((s) => s.account);
  const companion = useStore((s) => s.companion);
  const talk = useStore((s) => s.talk);
  const talkDays = useStore((s) => s.talkDays);
  const quiz = useStore((s) => s.quiz);
  const memories = useStore((s) => s.memories);
  const sessions = useStore((s) => s.sessions);
  const moods = useStore((s) => s.moods);
  const speak = useStore((s) => s.speak);
  const intention = useStore((s) => s.intention);
  const { say, addMemory, setSpeak, setIntention } = useStore.getState();

  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [menu, setMenu] = useState(false);
  const [pick, setPick] = useState(0);
  const [bob] = useState(() => new Animated.Value(0));
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const greeted = useRef(false);

  const ctx: Ctx | null = account && companion ? { name: account.name, companion, quiz, memories, sessions, moods } : null;

  const speakOut = (line: string) => {
    if (useStore.getState().speak) Speech.speak(line, { rate: 0.98 });
  };

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -8, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(bob, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => { loop.stop(); Speech.stop(); };
  }, [bob]);

  // The companion speaks first: an introduction once, then a fresh hello after a gap.
  useEffect(() => {
    if (!ctx || greeted.current) return;
    greeted.current = true;
    const opener = openingLine(ctx, talk);
    if (opener) say({ from: 'ai', text: opener.text, action: opener.action });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!ctx]);

  if (!ctx || !companion) return <Redirect href="/meet" />;

  const send = async (value: string) => {
    const line = value.trim();
    if (!line || typing) return;
    setText('');
    say({ from: 'me', text: line });
    setTyping(true);
    const reply = await getReply(line, talk, ctx);
    if (reply.memory) addMemory(reply.memory);
    say({ from: 'ai', text: reply.text, action: reply.action });
    setTyping(false);
    speakOut(reply.text);
  };

  const days = daysTogether(talkDays);
  const today = new Date().toDateString();
  const options = todaysIntentions();
  const needsIntention = intention?.date !== today;
  const upcoming = upcomingSessions(sessions)[0];
  const recent = talk.slice(-40);

  const round = (icon: React.ComponentProps<typeof Ionicons>['name'], label: string, onPress: () => void, active?: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active }} hitSlop={6} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: active ? c.ink : 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={21} color={active ? '#fff' : c.ink} />
    </Pressable>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#86BD7C' }}>
      <Scene width={width} height={win.height} />

      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {round('menu', 'Open today', () => setMenu(true))}
        <Pressable accessibilityRole="button" accessibilityLabel={`${companion.name} settings`} onPress={() => router.push('/companion')} style={{ backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: radius.pill, paddingHorizontal: 14, height: 36, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.ink }}>{companion.name}</Text>
          <Text style={{ fontSize: 13, color: c.sub }}>· Day {Math.max(1, days)}</Text>
        </Pressable>
        {round('bulb-outline', `What ${companion.name} remembers`, () => router.push('/memories'))}
      </View>

      <View style={{ height: Math.min(250, win.height * 0.3), alignItems: 'center', justifyContent: 'flex-end' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Animated.View style={{ transform: [{ translateY: bob }] }}>
            <Mug size={Math.min(190, win.height * 0.24)} tint={companion.color} mood={typing ? 'calm' : 'happy'} />
          </Animated.View>
          <View style={{ marginLeft: -18, marginBottom: 6 }}>
            <Plant stage={days} size={64} />
          </View>
        </View>
      </View>

      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, gap: 8, flexGrow: 1, justifyContent: 'flex-end' }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}>
        {recent.map((m) => (
          <View key={m.id} style={{ alignItems: m.from === 'me' ? 'flex-end' : 'flex-start', gap: 6 }}>
            <View style={{ maxWidth: '84%', backgroundColor: m.from === 'me' ? '#DDEEFB' : '#fff', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 }}>
              <Text style={{ fontSize: 16, lineHeight: 22, color: c.ink }}>{m.text}</Text>
            </View>
            {m.action ? <Button small kind="primary" label={m.action.label} icon="arrow-forward" onPress={() => router.push(m.action!.href)} /> : null}
          </View>
        ))}
        {typing ? (
          <View accessibilityLabel={`${companion.name} is typing`} style={{ alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text style={{ fontSize: 18, color: c.faint, letterSpacing: 2 }}>•••</Text>
          </View>
        ) : null}

        {needsIntention && !typing ? (
          <View style={{ backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.lg, padding: 16, gap: 8, alignItems: 'center', marginTop: 4 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: c.sub }}>Choose one intention for today</Text>
            <Text style={{ fontSize: 13, fontWeight: '800', color: c.primary }}>{options[pick].theme}</Text>
            <Text style={{ fontSize: 18, lineHeight: 24, textAlign: 'center', color: c.ink }}>{options[pick].text}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {options.map((o, i) => (
                <Pressable key={o.text} accessibilityRole="button" accessibilityLabel={`Intention ${i + 1}`} hitSlop={10} onPress={() => setPick(i)} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i === pick ? c.ink : c.line }} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button small kind="secondary" label="Another" onPress={() => setPick((pick + 1) % options.length)} />
              <Button
                small
                label="Choose"
                onPress={() => {
                  setIntention(options[pick].text);
                  const line = `Good one. I will ask you tonight how "${options[pick].text.toLowerCase()}" went.`;
                  say({ from: 'ai', text: line });
                  speakOut(line);
                }}
              />
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10 }}>
        {round(speak ? 'volume-high' : 'volume-mute', speak ? 'Turn voice replies off' : 'Turn voice replies on', () => { if (speak) Speech.stop(); setSpeak(!speak); }, speak)}
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => send(text)}
          multiline
          rows={1}
          submitBehavior="submit"
          placeholder={`Talk to ${companion.name}`}
          placeholderTextColor={c.faint}
          accessibilityLabel={`Message ${companion.name}`}
          style={{ flex: 1, minHeight: 44, maxHeight: 110, borderRadius: 22, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 11, fontSize: 16, color: c.ink }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!text.trim() || typing} onPress={() => send(text)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', opacity: text.trim() && !typing ? 1 : 0.35 }}>
          <Ionicons name="arrow-up" size={21} color="#fff" />
        </Pressable>
      </View>

      <Sheet visible={menu} onClose={() => setMenu(false)} title="Today">
        {upcoming ? (
          <SessionCard session={upcoming} />
        ) : (
          <View style={{ gap: 6 }}>
            <Button icon="videocam-outline" label="Talk to a human therapist" onPress={() => { setMenu(false); router.push('/(tabs)/therapy'); }} />
            <P small dim style={{ textAlign: 'center' }}>
              {sessionsLeft(sessions)} of {INCLUDED_SESSIONS} sessions left this month
            </P>
          </View>
        )}
        {intention?.date === today ? <P small dim>Today’s intention: {intention.text}</P> : null}
        <View>
          <Row icon="happy-outline" label="Daily check-in" onPress={() => { setMenu(false); router.push('/checkin'); }} />
          <Row icon="leaf-outline" label="Two-minute reset" onPress={() => { setMenu(false); router.push('/(tabs)/tools'); }} />
          <Row icon="people-outline" label="Teacher groups" last onPress={() => { setMenu(false); router.push('/(tabs)/groups'); }} />
        </View>
        <CrisisBanner />
      </Sheet>
    </KeyboardAvoidingView>
  );
}
