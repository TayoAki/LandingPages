import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { therapistById } from '@/lib/data';
import { canCancelFree, useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { whenLabel } from '@/lib/time';
import { Button, Field, H1, Notice, Option, P, Screen } from '@/lib/ui';

const REASONS = ['Something came up at school', 'I am not feeling up to it', 'I booked the wrong time', 'I would rather not say'];

// Flow 7b: cancel a session.
export default function CancelSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const cancel = useStore((s) => s.cancelSession);
  const [reason, setReason] = useState<string | undefined>();
  const [note, setNote] = useState('');
  const t = session ? therapistById(session.therapistId) : undefined;
  if (!session || !t) return null;
  const free = canCancelFree(session.start);

  return (
    <Screen
      back
      title="Cancel session"
      footer={
        <>
          <Button
            kind="danger"
            label="Cancel session"
            disabled={!reason}
            onPress={() => { cancel(session.id); router.dismissTo('/(tabs)/therapy'); }}
          />
          <Button kind="ghost" label="Move it instead" onPress={() => router.replace({ pathname: '/reschedule', params: { id: session.id } })} />
        </>
      }>
      <View style={{ gap: 6 }}>
        <H1>Cancel this session?</H1>
        <P dim>
          {whenLabel(session.start)} with {t.name}.
        </P>
      </View>
      <Notice icon={free ? 'checkmark-circle-outline' : 'alert-circle-outline'} tint={free ? c.primarySoft : c.dangerSoft}>
        {free
          ? 'You are inside the free window. The session goes back to your monthly allowance.'
          : 'It is too close to the start time to return this session to your allowance. Moving it is still free.'}
      </Notice>
      <View style={{ gap: 10 }}>
        <P style={{ fontWeight: '700' }}>Let {t.name.split(' ')[0]} know why</P>
        {REASONS.map((r) => <Option key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />)}
        <Field multiline value={note} onChangeText={setNote} placeholder={`Anything else for ${t.name.split(' ')[0]}? (optional)`} accessibilityLabel="Note" style={{ minHeight: 80 }} />
      </View>
    </Screen>
  );
}
