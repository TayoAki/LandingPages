import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { Button, Card, Field, Label, Notice, P, Row, Screen, Sheet, Toast, ToggleRow, useToast } from '@/lib/ui';

// Flow 17: privacy and data. Also where blocked members are managed (Flow 12).
export default function Privacy() {
  const p = useStore((s) => s.privacy);
  const handle = useStore((s) => s.handle);
  const blocked = useStore((s) => s.blocked);
  const { setPrivacy, unblock, deleteAccount } = useStore.getState();
  const [del, setDel] = useState(false);
  const [typed, setTyped] = useState('');
  const toast = useToast();

  return (
    <Screen back title="Privacy and data">
      <Toast text={toast.text} />
      <Notice icon="shield-checkmark-outline" tint={c.primarySoft}>
        Your school, district and union are never told you use Staffroom. Sessions are not recorded.
      </Notice>

      <Card>
        <Label>On this phone</Label>
        {/* TODO(production): enforce with expo-local-authentication on app foreground. */}
        <ToggleRow label="Lock with Face ID or passcode" detail="Ask every time the app opens." value={p.appLock} onChange={(v) => setPrivacy({ appLock: v })} />
        <ToggleRow label="Hide app content in the app switcher" value={p.hidePreviews} onChange={(v) => setPrivacy({ hidePreviews: v })} last />
      </Card>

      <Card>
        <Label>Sharing</Label>
        <ToggleRow
          label="Share check-ins with my therapist"
          detail="Lets your therapist see your mood trend before a session. Notes stay private either way."
          value={p.shareMoodWithTherapist}
          onChange={(v) => setPrivacy({ shareMoodWithTherapist: v })}
        />
        <ToggleRow label="Help improve Staffroom" detail="Anonymous usage statistics. Never session or post content." value={p.analytics} onChange={(v) => setPrivacy({ analytics: v })} last />
      </Card>

      <Card>
        <Label>Groups</Label>
        <View>
          <Row icon="eye-off-outline" label="Anonymous name" value={handle ?? 'Not set yet'} detail="Fixed once chosen, so nobody can impersonate you" />
        </View>
        <Text style={{ fontSize: 14, fontWeight: '700', color: c.ink, marginTop: 4 }}>Blocked members</Text>
        {blocked.length === 0 ? (
          <P small dim>You have not blocked anyone.</P>
        ) : (
          blocked.map((b) => (
            <View key={b} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <P>{b}</P>
              <Button small kind="secondary" label="Unblock" onPress={() => { unblock(b); toast.show(`${b} unblocked`); }} />
            </View>
          ))
        )}
      </Card>

      <Card>
        <Label>Your data</Label>
        <View>
          <Row icon="download-outline" label="Request a copy of my data" detail="Emailed within 30 days" onPress={() => toast.show('Request received')} />
          <Row icon="trash-outline" label="Delete my account" danger last onPress={() => { setTyped(''); setDel(true); }} />
        </View>
      </Card>

      <Sheet visible={del} onClose={() => setDel(false)} title="Delete your account?">
        <P dim>
          This removes your profile, check-ins, posts and booked sessions, and cancels your subscription. It cannot be undone. Session records your therapist is legally required to keep are retained by them.
        </P>
        <Field label='Type "delete" to confirm' value={typed} onChangeText={setTyped} autoCapitalize="none" autoCorrect={false} />
        <Button
          kind="danger"
          label="Delete account"
          disabled={typed.trim().toLowerCase() !== 'delete'}
          onPress={() => { setDel(false); deleteAccount(); router.replace('/welcome'); }}
        />
        <Button kind="secondary" label="Keep my account" onPress={() => setDel(false)} />
      </Sheet>
    </Screen>
  );
}
