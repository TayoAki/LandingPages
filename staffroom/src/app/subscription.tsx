import { useState } from 'react';
import { Text, View } from 'react-native';

import { EXTRA_SESSION_PRICE, INCLUDED_SESSIONS, PRICE_MONTHLY, SESSION_MINUTES } from '@/lib/config';
import { CANCEL_REASONS } from '@/lib/data';
import { sessionsUsed, upcomingSessions, useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { longDate } from '@/lib/time';
import { Button, Card, Chip, Chips, H1, Label, Notice, P, ProgressBar, Row, Screen, Sheet, Toast, useToast } from '@/lib/ui';

// Flow 16: manage and cancel on one screen. Cancel is a single confirmation;
// the reason is optional and asked afterwards.
export default function Subscription() {
  const sub = useStore((s) => s.sub);
  const sessions = useStore((s) => s.sessions);
  const { resumeSub, cancelSub } = useStore.getState();
  const [confirm, setConfirm] = useState(false);
  const toast = useToast();
  const used = sessionsUsed(sessions);
  const extras = sessions.filter((s) => s.extra && s.status !== 'canceled').length;
  const canceled = sub.status === 'canceled';
  const badge = canceled ? 'Ending' : sub.status === 'trial' ? 'Free trial' : 'Active';
  const end = sub.endsAt ?? sub.renewsAt;
  const endText = end ? longDate(end) : 'the end of your period';
  const after = upcomingSessions(sessions).filter((s) => end && new Date(s.start) > new Date(end)).length;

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
          {canceled ? <Row label="Ends on" value={endText} last /> : <Row label={sub.status === 'trial' ? 'First charge' : 'Renewal'} value={endText} last />}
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
            Your subscription is canceled. You keep full access until {endText}, and nothing more is charged.
          </Notice>
          <Button label="Restart subscription" onPress={() => { resumeSub(); toast.show('Subscription restarted'); }} />
          <Card>
            <P style={{ fontWeight: '700' }}>Mind telling us why? (optional)</P>
            <Chips>
              {CANCEL_REASONS.map((r) => (
                <Chip key={r} label={r} active={sub.cancelReason === r} onPress={() => { cancelSub(r); toast.show('Thank you'); }} />
              ))}
            </Chips>
          </Card>
        </>
      ) : (
        <Card>
          <View>
            <Row icon="receipt-outline" label="Payment method" detail="Managed by the App Store" />
            <Row icon="close-circle-outline" label="Cancel subscription" detail="Easily cancel anytime" danger last onPress={() => setConfirm(true)} />
          </View>
        </Card>
      )}

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Cancel Staffroom?">
        <P dim>
          You will not be charged again. You keep everything until {endText}.
          {after ? ` ${after} ${after === 1 ? 'session' : 'sessions'} booked after that date will be canceled.` : ''}
        </P>
        <Button kind="danger" label="Cancel subscription" onPress={() => { cancelSub(''); setConfirm(false); toast.show('Subscription canceled'); }} />
        <Button kind="secondary" label="Close" onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}
