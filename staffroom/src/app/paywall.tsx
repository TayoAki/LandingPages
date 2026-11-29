import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { purchaseMonthly, restorePurchases } from '@/lib/billing';
import { EXTRA_SESSION_PRICE, INCLUDED_SESSIONS, PRICE_MONTHLY, SESSION_MINUTES, TRIAL_DAYS } from '@/lib/config';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { DAY, longDate } from '@/lib/time';
import { Button, Card, H1, H2, IconName, Label, P, Screen, Sheet, useToast, Toast } from '@/lib/ui';

// Flow 3: paywall, how the trial works, purchase confirmation.
export default function Paywall() {
  const startTrial = useStore((s) => s.startTrial);
  const signOut = useStore((s) => s.signOut);
  const [step, setStep] = useState<'plan' | 'trial'>('plan');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const [chargeDate] = useState(() => longDate(new Date(Date.now() + TRIAL_DAYS * DAY)));

  const includes = [
    `${INCLUDED_SESSIONS} video sessions a month, ${SESSION_MINUTES} minutes each`,
    'Same-day booking with licensed therapists',
    'Every anonymous teacher group',
    'All guided resets and the daily check-in',
    `Extra sessions for $${EXTRA_SESSION_PRICE} when you need them`,
  ];

  const buy = async () => {
    setBusy(true);
    const res = await purchaseMonthly();
    setBusy(false);
    if (!res.ok) return toast.show('Purchase did not go through');
    setConfirm(false);
    startTrial();
    router.replace('/(tabs)');
  };

  const restore = async () => {
    const res = await restorePurchases();
    toast.show(res.found ? 'Subscription restored' : 'No earlier purchase found');
  };

  const timeline: { icon: IconName; title: string; body: string }[] = [
    { icon: 'checkmark', title: 'Done', body: 'Your plan is built and your therapist match is ready.' },
    { icon: 'lock-open-outline', title: 'Today', body: 'Book your first session and join any group. No charge.' },
    { icon: 'notifications-outline', title: `Day ${TRIAL_DAYS - 2}`, body: 'We remind you that the trial is ending. Cancel in two taps if it is not for you.' },
    { icon: 'star-outline', title: `Day ${TRIAL_DAYS}`, body: `Your subscription starts on ${chargeDate} at $${PRICE_MONTHLY} a month.` },
  ];

  if (step === 'trial') {
    return (
      <Screen
        back
        onBack={() => setStep('plan')}
        footer={
          <>
            <Button label={`Start ${TRIAL_DAYS}-day free trial`} onPress={() => setConfirm(true)} />
            <Text style={{ textAlign: 'center', fontSize: 13, color: c.sub }}>No charge today. Cancel anytime.</Text>
          </>
        }>
        <Toast text={toast.text} />
        <View style={{ gap: 8 }}>
          <H1>How your free trial works</H1>
          <P dim>
            Then ${PRICE_MONTHLY} a month. One private session elsewhere costs around $150.
          </P>
        </View>
        <View style={{ marginTop: 8 }}>
          {timeline.map((t, i) => (
            <View key={t.title} style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ alignItems: 'center' }}>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={t.icon} size={18} color="#fff" />
                </View>
                {i < timeline.length - 1 ? <View style={{ width: 4, flex: 1, minHeight: 28, backgroundColor: '#BFD8CC' }} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 22, gap: 2 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: c.ink }}>{t.title}</Text>
                <P small dim>{t.body}</P>
              </View>
            </View>
          ))}
        </View>

        <Sheet visible={confirm} onClose={() => (busy ? null : setConfirm(false))} title="Confirm subscription">
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <P>Staffroom Monthly</P>
              <P style={{ fontWeight: '700' }}>${PRICE_MONTHLY}.00 / month</P>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <P dim>{TRIAL_DAYS}-day free trial</P>
              <P dim>Starts today</P>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <P dim>First charge</P>
              <P dim>{chargeDate}</P>
            </View>
          </Card>
          <P small dim>
            Renews monthly until canceled. Cancel at least a day before renewal in Profile, Subscription.
          </P>
          {busy ? <ActivityIndicator color={c.primary} style={{ height: 54 }} /> : <Button label="Subscribe" onPress={buy} />}
        </Sheet>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <Button label="Continue" onPress={() => setStep('trial')} />
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20 }}>
            <Button small kind="ghost" label="Restore purchase" onPress={restore} />
            <Button small kind="ghost" label="Log out" onPress={() => { signOut(); router.replace('/welcome'); }} />
          </View>
        </>
      }>
      <Toast text={toast.text} />
      <View style={{ gap: 8, marginTop: 12 }}>
        <Label>Staffroom membership</Label>
        <H1>Talk to someone today, not in six weeks.</H1>
      </View>

      <Card style={{ borderRadius: radius.lg, borderColor: c.primary, borderWidth: 2, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <Text style={{ fontSize: 40, fontWeight: '800', color: c.ink, letterSpacing: -1 }}>${PRICE_MONTHLY}</Text>
          <Text style={{ fontSize: 16, color: c.sub, marginBottom: 8 }}>per month</Text>
          <View style={{ flex: 1 }} />
          <View style={{ backgroundColor: c.sunSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 8 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: c.ink }}>{TRIAL_DAYS} days free</Text>
          </View>
        </View>
        <View style={{ gap: 10 }}>
          {includes.map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <Ionicons name="checkmark-circle" size={20} color={c.primary} />
              <P style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{t}</P>
            </View>
          ))}
        </View>
      </Card>

      <Card tint={c.primarySoft}>
        <H2 style={{ fontSize: 16 }}>Private by design</H2>
        <P small dim>
          Your school and district are never told you are a member. Sessions are not recorded.
        </P>
      </Card>
      <P small dim style={{ textAlign: 'center' }}>
        Staffroom is not an emergency service. If you are in crisis, call or text 988.
      </P>
    </Screen>
  );
}
