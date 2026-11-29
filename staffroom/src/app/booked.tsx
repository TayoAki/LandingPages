import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Platform, View } from 'react-native';

import { SESSION_MINUTES } from '@/lib/config';
import { therapistById } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { whenLabel } from '@/lib/time';
import { Button, Card, H1, IconBadge, P, Row, Screen, Toast, useToast } from '@/lib/ui';

// Flow 6, step 3: booked.
export default function Booked() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const lead = useStore((s) => s.notif.reminderLead);
  const reminders = useStore((s) => s.notif.sessionReminders);
  const toast = useToast();
  const t = session ? therapistById(session.therapistId) : undefined;
  if (!session || !t) return null;

  const addToCalendar = () => {
    // Opens a prefilled calendar event. Swap for expo-calendar to write the event directly.
    const fmt = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const start = new Date(session.start);
    const end = new Date(start.getTime() + SESSION_MINUTES * 60_000);
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Staffroom session')}&dates=${fmt(start)}/${fmt(end)}`;
    if (Platform.OS === 'web') window.open(url, '_blank');
    else Linking.openURL(url).catch(() => toast.show('Could not open your calendar'));
  };

  return (
    <Screen
      close
      onBack={() => router.dismissTo('/(tabs)/therapy')}
      footer={<Button label="Done" onPress={() => router.dismissTo('/(tabs)/therapy')} />}>
      <Toast text={toast.text} />
      <View style={{ alignItems: 'center', gap: 12, marginTop: 16 }}>
        <IconBadge icon="checkmark" size={64} tint={c.primary} color="#fff" />
        <H1 style={{ textAlign: 'center' }}>You are booked</H1>
        <P dim style={{ textAlign: 'center' }}>
          {whenLabel(session.start)} with {t.name}. The event title on your calendar will not mention therapy.
        </P>
      </View>
      <Card>
        <Row icon="calendar-outline" label="Add to calendar" onPress={addToCalendar} />
        <Row
          icon="notifications-outline"
          label="Reminder"
          value={reminders ? `${lead} min before` : 'Off'}
          onPress={() => router.push('/notifications')}
        />
        <Row icon="create-outline" label="Move or cancel" last onPress={() => router.push(`/session/${session.id}`)} />
      </Card>
      <Card tint={c.sunSoft}>
        <P style={{ fontWeight: '700' }}>Before your session</P>
        <P small dim>
          Find somewhere you can close the door: your car, an empty classroom, the walk home. Headphones help.
        </P>
      </Card>
    </Screen>
  );
}
