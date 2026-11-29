import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Mug } from '@/lib/art';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { ago } from '@/lib/time';
import { Button, Field, H1, Notice, P, Screen, Sheet, Toast, useToast } from '@/lib/ui';

// Everything the companion remembers, in plain sight. Anything can be removed.
export default function Memories() {
  const companion = useStore((s) => s.companion);
  const memories = useStore((s) => s.memories);
  const { addMemory, removeMemory, clearMemories } = useStore.getState();
  const [draft, setDraft] = useState('');
  const [confirm, setConfirm] = useState(false);
  const toast = useToast();
  const name = companion?.name ?? 'Your companion';

  const add = () => {
    const t = draft.trim();
    if (t.length < 3) return;
    addMemory(t.charAt(0).toUpperCase() + t.slice(1));
    setDraft('');
    toast.show('Remembered');
  };

  return (
    <Screen back title="Memories">
      <Toast text={toast.text} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Mug size={72} tint={companion?.color} mood="calm" />
        <View style={{ flex: 1, gap: 2 }}>
          <H1 style={{ fontSize: 24, lineHeight: 30 }}>What {name} remembers</H1>
          <P small dim>So you do not have to explain your school from scratch every time.</P>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Field value={draft} onChangeText={setDraft} onSubmitEditing={add} maxLength={160} placeholder={`Tell ${name} something to remember`} accessibilityLabel="New memory" />
        <Button small kind="secondary" icon="add" label="Add memory" disabled={draft.trim().length < 3} onPress={add} />
        <P small dim>You can also type “remember that…” in the conversation.</P>
      </View>

      {memories.length === 0 ? (
        <P dim style={{ textAlign: 'center', paddingVertical: 20 }}>Nothing yet. {name} only keeps what you tell it to, or what you shared when you signed up.</P>
      ) : (
        <View style={{ gap: 8 }}>
          {[...memories].reverse().map((m) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, paddingVertical: 12, paddingLeft: 14, paddingRight: 6 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, lineHeight: 22, color: c.ink }}>{m.text}</Text>
                <P small dim>{ago(m.at)}</P>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Forget: ${m.text}`} hitSlop={6} onPress={() => { removeMemory(m.id); toast.show('Forgotten'); }} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={20} color={c.faint} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <Notice icon="lock-closed-outline">
        Memories stay private to you. They are not shown to therapists, groups or your school.
      </Notice>
      {memories.length ? <Button kind="dangerGhost" label="Forget everything" onPress={() => setConfirm(true)} /> : null}

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Forget everything?">
        <P dim>{name} will lose all {memories.length} memories. Your conversation stays unless you clear it separately.</P>
        <Button kind="danger" label="Forget everything" onPress={() => { clearMemories(); setConfirm(false); }} />
        <Button kind="secondary" label="Keep them" onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}
