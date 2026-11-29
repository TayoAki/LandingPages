import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { HOTLINES_BY_COUNTRY } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { Button, H1, Notice, Option, P, Screen, Sheet, Toast, useToast } from '@/lib/ui';

// Flow 15: crisis help. Reachable from every therapy and community screen.
export default function Crisis() {
  const toast = useToast();
  const code = useStore((s) => s.country);
  const setCountry = useStore((s) => s.setCountry);
  const [picker, setPicker] = useState(false);
  const country = HOTLINES_BY_COUNTRY[code] ?? HOTLINES_BY_COUNTRY.US;
  const open = (url: string) => Linking.openURL(url).catch(() => toast.show('Could not start the call from this device'));

  return (
    <Screen
      close
      title="Get help now"
      right={
        <Pressable accessibilityRole="button" accessibilityLabel={`Country: ${country.name}. Change`} onPress={() => setPicker(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: c.line, paddingHorizontal: 10, height: 36 }}>
          <Text style={{ fontSize: 18 }}>{country.flag}</Text>
          <Text style={{ fontSize: 12, color: c.sub }}>▾</Text>
        </Pressable>
      }>
      <Toast text={toast.text} />
      <View style={{ gap: 8 }}>
        <H1>Help is available</H1>
        <P dim>If you or someone you know is in distress or thinking about self-harm, reach out now.</P>
        <Text style={{ alignSelf: 'flex-start', backgroundColor: c.accentSoft, color: c.ink, fontSize: 15, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' }}>
          Free, confidential and open 24/7
        </Text>
      </View>

      <View style={{ backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16 }}>
        {country.lines.map((h, i) => (
          <View key={h.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: i === country.lines.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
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
        Worried about a student rather than yourself? Follow your school’s reporting procedure, and call emergency services if a child is in immediate danger.
      </P>

      <Sheet visible={picker} onClose={() => setPicker(false)} title="Where are you?">
        <View style={{ gap: 8 }}>
          {Object.entries(HOTLINES_BY_COUNTRY).map(([k, v]) => (
            <Option key={k} emoji={v.flag} label={v.name} selected={k === code} onPress={() => { setCountry(k); setPicker(false); }} />
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}
