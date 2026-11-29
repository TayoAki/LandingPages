import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { EXTRA_SESSION_PRICE, INCLUDED_SESSIONS, PRICE_MONTHLY, SESSION_MINUTES } from '@/lib/config';
import { sessionsUsed, useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { longDate } from '@/lib/time';
import { Button, Card, H1, Label, Notice, P, ProgressBar, Row, Screen, Toast, useToast } from '@/lib/ui';

// Flow 16, step 1: manage subscription.
export default function Subscription() {
  const sub = useStore((s) => s.sub);
  const sessions = useStore((s) => s.sessions);
  const resume = useStore((s) => s.resumeSub);
  const toast = useToast();
  const used = sessionsUsed(sessions);
  const extras = sessions.filter((s) => s.extra && s.status !== 'canceled').length;
  const canceled = sub.status === 'canceled';
  const badge = canceled ? 'Ending' : sub.status === 'trial' ? 'Free trial' : 'Active';

  return (
    <Screen back title="Subscription">
      <Toast text={toast.text} />
      <Card style={{ borderRadius: radius.lg, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Label>Staffroom Monthly</Label>
          <View style={{ backgroundColor: canceled ? c.sunSoft : c.primarySoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: c.ink }}>{badge}</Text>
          </View>
        </View>
        <H1>
          ${PRICE_MONTHLY}
          <Text style={{ fontSize: 16, fontWeight: '500', color: c.sub }}> per month</Text>
        </H1>
        <View>
          {sub.startedAt ? <Row label="Member since" value={longDate(sub.startedAt)} /> : null}
          {canceled ? (
            <Row label="Access ends" value={sub.endsAt ? longDate(sub.endsAt) : ''} last />
          ) : (
            <Row label={sub.status === 'trial' ? 'First charge' : 'Next charge'} value={sub.renewsAt ? longDate(sub.renewsAt) : ''} last />
          )}
        </View>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <P style={{ fontWeight: '700' }}>Sessions this month</P>
          <P dim>
            {Math.min(used, INCLUDED_SESSIONS)} of {INCLUDED_SESSIONS} used
          </P>
        </View>
        <ProgressBar value={used / INCLUDED_SESSIONS} />
        <P small dim>
          {SESSION_MINUTES} minutes each. Extra sessions are ${EXTRA_SESSION_PRICE}.{extras ? ` You have booked ${extras} extra.` : ''}
        </P>
      </Card>

      {canceled ? (
        <>
          <Notice icon="time-outline">
            Your subscription is canceled. You keep full access until {sub.endsAt ? longDate(sub.endsAt) : 'the end of the period'}, and nothing more is charged.
          </Notice>
          <Button label="Keep my subscription" onPress={() => { resume(); toast.show('Subscription resumed'); }} />
        </>
      ) : (
        <Card>
          <View>
            <Row icon="receipt-outline" label="Payment method" detail="Managed by the App Store" />
            <Row icon="close-circle-outline" label="Cancel subscription" danger last onPress={() => router.push('/cancel-subscription')} />
          </View>
        </Card>
      )}
      <P small dim style={{ textAlign: 'center' }}>Canceling takes two taps. No phone call, no retention offers you have to click through.</P>
    </Screen>
  );
}
