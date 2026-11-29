import { Portrait } from '@/lib/art';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SESSION_MINUTES } from '@/lib/config';
import { therapistById } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, IconName, Sheet, goBack } from '@/lib/ui';

// Flow 8: join the video session.
// check -> waiting -> live -> (end) -> rate
//
// TODO(production): this screen owns the layout, permissions, timer and controls.
// The remote tile is a placeholder. Connect a HIPAA-eligible video SDK (Daily, Twilio
// or LiveKit under a BAA) where `stage === 'live'` renders the therapist tile, and
// drive mute/camera through that SDK's local participant.

type Stage = 'check' | 'waiting' | 'live';

export default function Call() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const complete = useStore((s) => s.completeSession);
  const t = session ? therapistById(session.therapistId) : undefined;

  const [cam, requestCam] = useCameraPermissions();
  const [mic, requestMic] = useMicrophonePermissions();
  const [stage, setStage] = useState<Stage>('check');
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [front, setFront] = useState(true);
  const [left, setLeft] = useState(SESSION_MINUTES * 60);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [asking, setAsking] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  // Local only. TODO(production): send through the video SDK's data channel.
  const [messages, setMessages] = useState<string[]>([]);

  // Therapist "joins" a few seconds after the teacher enters the room.
  useEffect(() => {
    if (stage !== 'waiting') return;
    const timer = setTimeout(() => setStage('live'), 3500);
    return () => clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'live') return;
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [stage]);

  const finish = () => {
    if (!session) return;
    complete(session.id);
    router.replace(`/rate/${session.id}`);
  };

  useEffect(() => {
    if (stage === 'live' && left === 0) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, stage]);

  if (!session || !t) return null;
  const first = t.name.split(' ')[0];
  const camGranted = !!cam?.granted;
  const micGranted = !!mic?.granted;
  const showSelf = camGranted && camOn;

  const allow = async () => {
    setAsking(true);
    try {
      if (!camGranted) await requestCam();
      if (!micGranted) await requestMic();
    } catch {
      // Permission prompts can fail on unsupported devices. The call still works audio-only.
    }
    setAsking(false);
  };

  const self = (w: number, h: number) => (
    <View style={{ width: w, height: h, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#31453E', borderWidth: 1, borderColor: '#4A6158', alignItems: 'center', justifyContent: 'center' }}>
      {showSelf ? (
        <CameraView style={{ width: w, height: h }} facing={front ? 'front' : 'back'} mirror={front} />
      ) : (
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Ionicons name="videocam-off" size={w > 150 ? 30 : 20} color="#9DB3AA" />
          {w > 150 ? <Text style={{ color: '#9DB3AA', fontSize: 13 }}>{camGranted ? 'Camera off' : 'Camera not allowed'}</Text> : null}
        </View>
      )}
      {!micOn || !micGranted ? (
        <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 12, padding: 4 }}>
          <Ionicons name="mic-off" size={14} color="#fff" />
        </View>
      ) : null}
    </View>
  );

  const control = (icon: IconName, label: string, onPress: () => void, opts: { off?: boolean; danger?: boolean; disabled?: boolean } = {}) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={opts.disabled}
      onPress={onPress}
      style={{
        width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', opacity: opts.disabled ? 0.4 : 1,
        backgroundColor: opts.danger ? c.danger : opts.off ? '#fff' : c.nightSoft,
      }}>
      <Ionicons name={icon} size={24} color={opts.danger ? '#fff' : opts.off ? c.night : '#fff'} />
    </Pressable>
  );

  const controls = (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
      {control(micOn && micGranted ? 'mic' : 'mic-off', micOn ? 'Mute' : 'Unmute', () => setMicOn(!micOn), { off: !micOn || !micGranted, disabled: !micGranted })}
      {control(camOn && camGranted ? 'videocam' : 'videocam-off', camOn ? 'Turn camera off' : 'Turn camera on', () => setCamOn(!camOn), { off: !camOn || !camGranted, disabled: !camGranted })}
      {control('camera-reverse-outline', 'Flip camera', () => setFront(!front), { disabled: !showSelf })}
      {stage !== 'check' ? control('call', 'End session', () => (stage === 'live' ? setConfirmEnd(true) : goBack()), { danger: true }) : null}
    </View>
  );

  const shell = (children: React.ReactNode) => (
    <View style={{ flex: 1, backgroundColor: c.night, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) + 8, paddingHorizontal: 20, gap: 16 }}>
      {children}
    </View>
  );

  if (stage === 'check') {
    return shell(
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={goBack} hitSlop={10} style={{ width: 44, height: 44, justifyContent: 'center' }}>
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
          <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 16, fontWeight: '600', marginRight: 44 }}>Get ready</Text>
        </View>
        <View style={{ alignItems: 'center', gap: 14, flex: 1, justifyContent: 'center' }}>
          {self(220, 290)}
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700', textAlign: 'center' }}>
            {SESSION_MINUTES} minutes with {first}
          </Text>
          <Text style={{ color: '#9DB3AA', fontSize: 15, textAlign: 'center', lineHeight: 21 }}>
            Somewhere private with the door closed is best. Headphones keep it between you two.
          </Text>
          {!camGranted || !micGranted ? (
            <View style={{ backgroundColor: c.nightSoft, borderRadius: radius.md, padding: 14, gap: 10, width: '100%' }}>
              <Text style={{ color: '#fff', fontSize: 15, lineHeight: 21 }}>
                {first} needs to {!micGranted ? 'hear' : 'see'} you. Allow {[!camGranted && 'camera', !micGranted && 'microphone'].filter(Boolean).join(' and ')} access to continue.
              </Text>
              {(cam && !cam.canAskAgain && !camGranted) || (mic && !mic.canAskAgain && !micGranted) ? (
                <Button small kind="light" label="Open Settings" onPress={() => Linking.openSettings().catch(() => {})} />
              ) : asking ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Button small kind="light" label="Allow access" onPress={allow} />
              )}
            </View>
          ) : null}
        </View>
        {controls}
        <Button kind="light" icon="videocam" label={micGranted ? 'Join now' : 'Join without microphone'} onPress={() => setStage('waiting')} />
      </>
    );
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const low = left <= 120;

  return shell(
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: c.nightSoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 }}>
          <Ionicons name="lock-closed" size={13} color="#8FD3B4" />
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Private · not recorded</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open chat" hitSlop={8} onPress={() => setChatOpen(true)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.nightSoft, alignItems: 'center', justifyContent: 'center', marginLeft: 'auto', marginRight: 8 }}>
          <Ionicons name="chatbubble-ellipses-outline" size={18} color="#fff" />
          {messages.length ? <View style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: c.sun }} /> : null}
        </Pressable>
        {stage === 'live' ? (
          <View accessibilityLabel={`${mm} minutes ${ss} seconds left`} style={{ backgroundColor: low ? c.sun : c.nightSoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 }}>
            <Text style={{ color: low ? c.night : '#fff', fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
              {mm}:{ss} left
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ flex: 1, borderRadius: radius.lg, backgroundColor: c.nightSoft, alignItems: 'center', justifyContent: 'center', gap: 12, overflow: 'hidden' }}>
        <Portrait id={t.id} size={112} />
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700' }}>{t.name}</Text>
        {stage === 'waiting' ? (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <ActivityIndicator color="#9DB3AA" />
            <Text style={{ color: '#9DB3AA', fontSize: 15 }}>{first} is joining</Text>
          </View>
        ) : (
          <Text style={{ color: '#9DB3AA', fontSize: 15 }}>Connected</Text>
        )}
        <View style={{ position: 'absolute', right: 12, bottom: 12 }}>{self(96, 128)}</View>
        {stage === 'live' && low ? (
          <View style={{ position: 'absolute', top: 12, left: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: radius.md, padding: 10 }}>
            <Text style={{ color: '#fff', fontSize: 14, textAlign: 'center' }}>Two minutes left. A good time to agree on one next step.</Text>
          </View>
        ) : null}
      </View>

      {controls}

      <Sheet visible={chatOpen} onClose={() => setChatOpen(false)} title={`Chat with ${first}`}>
        {messages.length === 0 ? (
          <Text style={{ fontSize: 14, lineHeight: 20, color: c.sub }}>Useful if the sound drops or you want to share a link. Messages disappear when the session ends.</Text>
        ) : (
          <View style={{ gap: 8 }}>
            {messages.slice(-5).map((m, i) => (
              <View key={i} style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: c.primary, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
                <Text style={{ color: '#fff', fontSize: 15 }}>{m}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor={c.faint}
            accessibilityLabel="Chat message"
            style={{ flex: 1, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16, fontSize: 16, color: c.ink }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            disabled={!draft.trim()}
            onPress={() => { setMessages((m) => [...m, draft.trim()]); setDraft(''); }}
            style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', opacity: draft.trim() ? 1 : 0.4 }}>
            <Ionicons name="arrow-up" size={20} color="#fff" />
          </Pressable>
        </View>
      </Sheet>

      <Sheet visible={confirmEnd} onClose={() => setConfirmEnd(false)} title="End the session?">
        <Text style={{ fontSize: 15, lineHeight: 21, color: c.sub }}>
          You still have {mm}:{ss}. Ending now uses the full session.
        </Text>
        <Button kind="danger" label="End session" onPress={finish} />
        <Button kind="secondary" label="Stay in session" onPress={() => setConfirmEnd(false)} />
      </Sheet>
    </>
  );
}
