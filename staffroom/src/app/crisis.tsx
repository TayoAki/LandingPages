import { Linking, Text, View } from 'react-native';

import { HOTLINES } from '@/lib/data';
import { c, radius } from '@/lib/theme';
import { Button, H1, Notice, P, Screen, Toast, useToast } from '@/lib/ui';

// Flow 15: crisis help. Reachable from every therapy and community screen.
export default function Crisis() {
  const toast = useToast();
  const open = (url: string) => Linking.openURL(url).catch(() => toast.show('Could not start the call from this device'));

  return (
    <Screen close title="Get help now">
      <Toast text={toast.text} />
      <View style={{ gap: 8 }}>
        <H1>Help is available</H1>
        <P dim>If you or someone you know is in distress or thinking about self-harm, reach out now.</P>
        <Text style={{ alignSelf: 'flex-start', backgroundColor: c.accentSoft, color: c.ink, fontSize: 15, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' }}>
          Free, confidential and open 24/7
        </Text>
      </View>

      <View style={{ backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16 }}>
        {HOTLINES.map((h, i) => (
          <View key={h.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: i === HOTLINES.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{h.name}</Text>
              <P small dim>{h.detail}</P>
            </View>
            <Button small kind={i === 0 ? 'primary' : 'secondary'} label={h.label} onPress={() => open(h.action)} />
          </View>
        ))}
      </View>

      <Notice icon="alert-circle-outline">
        Staffroom is not a crisis service. Sessions here are scheduled, and therapists cannot respond to emergencies.
      </Notice>
      <P small dim>
        Worried about a student rather than yourself? Follow your school’s reporting procedure, and call 911 if a child is in immediate danger.
      </P>
    </Screen>
  );
}
