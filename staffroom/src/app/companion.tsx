import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Mug, Plant } from '@/lib/art';
import { COLORS, VIBES } from '@/lib/companion';
import { daysTogether, useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, Card, Field, Label, Notice, Option, P, Row, Screen, Sheet, ToggleRow } from '@/lib/ui';

// Companion settings: name, look, personality, voice, and what it keeps.
export default function CompanionSettings() {
  const companion = useStore((s) => s.companion);
  const talkDays = useStore((s) => s.talkDays);
  const memories = useStore((s) => s.memories);
  const speak = useStore((s) => s.speak);
  const { setCompanion, setSpeak, clearTalk } = useStore.getState();
  const [name, setName] = useState(companion?.name ?? '');
  const [confirm, setConfirm] = useState(false);
  if (!companion) return null;
  const days = daysTogether(talkDays);

  return (
    <Screen back title="Your companion">
      <View style={{ alignItems: 'center', backgroundColor: '#E4F3EC', borderRadius: radius.lg, paddingVertical: 18, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Mug size={120} tint={companion.color} />
          <View style={{ marginLeft: -12 }}><Plant stage={days} size={52} /></View>
        </View>
        <Text style={{ fontSize: 15, fontWeight: '700', color: c.ink }}>
          {days <= 1 ? 'Day 1 together' : `${days} days together`}
        </Text>
        <P small dim>The plant grows a little each day you talk.</P>
      </View>

      <Card>
        <Label>Name</Label>
        <Field value={name} onChangeText={setName} maxLength={16} accessibilityLabel="Companion name" onBlur={() => name.trim().length >= 2 && setCompanion({ name: name.trim() })} />
        <Label>Color</Label>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {COLORS.map((col, i) => (
            <Pressable key={col} accessibilityRole="button" accessibilityLabel={`Color ${i + 1}`} accessibilityState={{ selected: companion.color === col }} onPress={() => setCompanion({ color: col })} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: col, borderWidth: 4, borderColor: companion.color === col ? c.ink : 'transparent' }} />
          ))}
        </View>
      </Card>

      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: c.ink }}>How it talks to you</Text>
        {VIBES.map((v) => <Option key={v.id} label={`${v.label}. ${v.blurb}`} selected={companion.vibe === v.id} onPress={() => setCompanion({ vibe: v.id })} />)}
      </View>

      <Card>
        <ToggleRow label="Voice replies" detail={`${companion.name} reads its replies aloud. Use headphones at school.`} value={speak} onChange={setSpeak} />
        <Row icon="bulb-outline" label="Memories" value={String(memories.length)} onPress={() => router.push('/memories')} />
        <Row icon="trash-outline" label="Clear conversation" danger last onPress={() => setConfirm(true)} />
      </Card>

      <Notice icon="information-circle-outline">
        {companion.name} is an AI companion, not a therapist, and can get things wrong. In a crisis it will always point you to 988.
      </Notice>

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Clear the conversation?">
        <P dim>All messages are removed from this phone. Memories and your plant are kept.</P>
        <Button kind="danger" label="Clear conversation" onPress={() => { clearTalk(); setConfirm(false); }} />
        <Button kind="secondary" label="Cancel" onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}
