import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { REPORT_REASONS } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { Button, CrisisBanner, Field, H1, IconBadge, Notice, Option, P, Screen, goBack } from '@/lib/ui';

// Flow 12: report a post or reply, with the option to block its author.
export default function Report() {
  const { targetId, author, kind } = useLocalSearchParams<{ targetId: string; author: string; kind: string }>();
  const { report, block } = useStore.getState();
  const [reason, setReason] = useState<string | undefined>();
  const [detail, setDetail] = useState('');
  const [sent, setSent] = useState(false);
  const [alsoBlocked, setAlsoBlocked] = useState(false);
  const danger = reason === REPORT_REASONS[0];

  const leave = () => {
    // The reported post is now hidden, so step back past it.
    goBack();
    if (kind === 'post' && router.canGoBack()) router.back();
  };

  if (sent) {
    return (
      <Screen close onBack={leave} footer={<Button label="Done" onPress={leave} />}>
        <View style={{ alignItems: 'center', gap: 12, marginTop: 24 }}>
          <IconBadge icon="shield-checkmark-outline" size={64} />
          <H1 style={{ textAlign: 'center' }}>Report sent</H1>
          <P dim style={{ textAlign: 'center' }}>
            A moderator will review it. The {kind} is hidden for you now, and {author} is not told who reported it.
          </P>
        </View>
        {alsoBlocked ? (
          <Notice icon="eye-off-outline" tint={c.primarySoft}>{author} is blocked. You will not see anything else they write.</Notice>
        ) : (
          <Button kind="secondary" icon="eye-off-outline" label={`Also block ${author}`} onPress={() => { block(author); setAlsoBlocked(true); }} />
        )}
        {danger ? (
          <>
            <Notice icon="heart-outline" tint={c.sky}>
              Thank you for looking out for them. Reports about safety go to the front of the moderator queue.
            </Notice>
            <CrisisBanner />
          </>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen
      close
      title={`Report ${kind}`}
      footer={<Button label="Send report" disabled={!reason} onPress={() => { report(targetId); setSent(true); }} />}>
      <View style={{ gap: 6 }}>
        <H1>What is wrong with this {kind}?</H1>
        <P dim>Written by {author}. Reports are anonymous.</P>
      </View>
      <View style={{ gap: 10 }}>
        {REPORT_REASONS.map((r) => <Option key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />)}
      </View>
      {danger ? (
        <Notice icon="medkit-outline" tint={c.sky}>
          Moderators can reach out to this member, but they are not an emergency service. If someone is in immediate danger, call 911 or 988.
        </Notice>
      ) : null}
      {reason ? <Field multiline value={detail} onChangeText={setDetail} placeholder="Anything else the moderator should know? (optional)" accessibilityLabel="More detail" /> : null}
    </Screen>
  );
}
