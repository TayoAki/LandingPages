import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { SocialButtons } from '@/lib/blocks';
import { validEmail } from '@/lib/config';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { Button, Field, H1, Notice, P, Screen } from '@/lib/ui';

// Flow 1, step 3: create the account after the quiz, so the plan can be saved to it.
export default function Signup() {
  const createAccount = useStore((s) => s.createAccount);
  const socialSignUp = useStore((s) => s.socialSignUp);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);

  const errs = {
    name: name.trim() ? undefined : 'Enter the name you would like us to use',
    email: validEmail(email) ? undefined : 'Enter a valid email address',
    password: password.length >= 8 ? undefined : 'Use at least 8 characters',
  };
  const ok = !errs.name && !errs.email && !errs.password;

  const submit = () => {
    setTried(true);
    if (!ok) return;
    createAccount(name.trim().split(/\s+/)[0], email.trim().toLowerCase());
    router.replace('/meet');
  };

  return (
    <Screen back footer={<Button label="Create account" onPress={submit} />}>
      <View style={{ gap: 8 }}>
        <H1>Save your answers</H1>
        <P dim>Create an account and we will build your plan.</P>
      </View>
      <Field label="First name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="given-name" error={tried ? errs.name : undefined} />
      <Field
        label="Personal email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={tried ? errs.email : undefined}
      />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" error={tried ? errs.password : undefined} />
      <SocialButtons onPick={(provider) => { socialSignUp(provider); router.replace('/meet'); }} />
      <Notice icon="lock-closed-outline">
        Use a personal email, not your school one. Your district is never told you are here, and nothing in this app is shared with your employer.
      </Notice>
      <Text style={{ fontSize: 13, lineHeight: 18, color: c.sub, textAlign: 'center' }}>
        By creating an account you agree to the Terms of Use and Privacy Policy.
      </Text>
    </Screen>
  );
}
