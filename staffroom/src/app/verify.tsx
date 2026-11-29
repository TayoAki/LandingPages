import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { DEMO_MODE } from '@/lib/config';
import { useStore } from '@/lib/store';
import { Button, Field, H1, Notice, P, Screen } from '@/lib/ui';

// Flow 4, step 2: six-digit email code with a resend timer.
export default function Verify() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const signIn = useStore((s) => s.signIn);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [wait, setWait] = useState(30);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const submit = () => {
    // Mock auth: any six digits pass. The real check happens on the server.
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code');
    signIn();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };

  return (
    <Screen back footer={<Button label="Log in" disabled={code.length < 6} onPress={submit} />}>
      <View style={{ gap: 8 }}>
        <H1>Check your email</H1>
        <P dim>We sent a 6-digit code to {email}.</P>
      </View>
      <Field
        label="Code"
        value={code}
        onChangeText={(t) => { setCode(t.replace(/\D/g, '').slice(0, 6)); setError(undefined); }}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        error={error}
        style={{ fontSize: 26, letterSpacing: 8, textAlign: 'center', fontWeight: '700' }}
      />
      {DEMO_MODE ? <Notice>Demo build: no email is sent. Any six digits will log you in.</Notice> : null}
      <Button kind="ghost" disabled={wait > 0} label={wait > 0 ? `Resend code in ${wait}s` : 'Resend code'} onPress={() => setWait(30)} />
    </Screen>
  );
}
