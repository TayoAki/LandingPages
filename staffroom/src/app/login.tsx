import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { SocialButtons } from '@/lib/blocks';
import { validEmail } from '@/lib/config';
import { useStore } from '@/lib/store';
import { Button, Field, H1, P, Screen } from '@/lib/ui';

// Flow 4, step 1: enter email, then choose password or an emailed code.
// The code route doubles as account recovery, so there is no separate reset flow.
export default function Login() {
  const account = useStore((s) => s.account);
  const signIn = useStore((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [mode, setMode] = useState<'email' | 'choose' | 'password'>('email');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();

  const known = () => account && account.email === email.trim().toLowerCase();

  const submitEmail = () => {
    if (!validEmail(email)) return setError('Enter a valid email address');
    // Mock auth: only the account stored on this device exists.
    if (!known()) return setError('We could not find an account with that email');
    setError(undefined);
    setMode('choose');
  };

  if (mode === 'email') {
    return (
      <Screen back footer={<Button label="Continue" onPress={submitEmail} />}>
        <View style={{ gap: 8 }}>
          <H1>Welcome back</H1>
          <P dim>Enter the email you signed up with.</P>
        </View>
        <Field label="Email" value={email} onChangeText={(t) => { setEmail(t); setError(undefined); }} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={error} />
        <SocialButtons
          onPick={(provider) => {
            // Mock: succeeds only if this device's account was created with that provider.
            if (account?.email === `${provider}-demo@example.com`) { signIn(); router.replace('/'); }
            else setError(`No Staffroom account is linked to that ${provider === 'apple' ? 'Apple' : 'Google'} ID`);
          }}
        />
        <Button kind="ghost" label="New here? Get started" onPress={() => router.replace('/quiz')} />
      </Screen>
    );
  }

  if (mode === 'choose') {
    return (
      <Screen back onBack={() => setMode('email')}>
        <View style={{ gap: 8 }}>
          <H1>Confirm it is you</H1>
          <P dim>{email.trim().toLowerCase()}</P>
        </View>
        <View style={{ gap: 12, marginTop: 8 }}>
          <Button kind="secondary" icon="mail-outline" label="Email me a code" onPress={() => router.push({ pathname: '/verify', params: { email: email.trim().toLowerCase() } })} />
          <Button kind="secondary" icon="key-outline" label="Use my password" onPress={() => setMode('password')} />
        </View>
        <P small dim style={{ textAlign: 'center' }}>Forgot your password? The emailed code gets you back in.</P>
      </Screen>
    );
  }

  return (
    <Screen
      back
      onBack={() => setMode('choose')}
      footer={
        <Button
          label="Log in"
          onPress={() => {
            // Mock auth: any password of 8+ characters is accepted on this device.
            if (password.length < 8) return setError('That password is not right');
            signIn();
            router.replace('/');
          }}
        />
      }>
      <View style={{ gap: 8 }}>
        <H1>Enter your password</H1>
        <P dim>{email.trim().toLowerCase()}</P>
      </View>
      <Field label="Password" value={password} onChangeText={(t) => { setPassword(t); setError(undefined); }} secureTextEntry autoComplete="current-password" error={error} />
      <Button kind="ghost" label="Email me a code instead" onPress={() => router.push({ pathname: '/verify', params: { email: email.trim().toLowerCase() } })} />
    </Screen>
  );
}
