import { useStore } from '@/lib/store';
import { Card, Chip, Chips, Label, Notice, P, Screen, ToggleRow } from '@/lib/ui';

const LEADS = [10, 30, 60] as const;
const TIMES = ['7:00 AM', '12:00 PM', '3:45 PM', '8:00 PM'];

// Flow 17: notification settings.
// TODO(production): these preferences are stored only. Schedule the reminders with
// expo-notifications and send group replies as push from the server.
export default function Notifications() {
  const n = useStore((s) => s.notif);
  const set = useStore((s) => s.setNotif);

  return (
    <Screen back title="Notifications">
      <Card>
        <Label>Sessions</Label>
        <ToggleRow label="Session reminders" detail="So a session never gets lost in a school day." value={n.sessionReminders} onChange={(v) => set({ sessionReminders: v })} last={!n.sessionReminders} />
        {n.sessionReminders ? (
          <>
            <P small dim>Remind me</P>
            <Chips>
              {LEADS.map((m) => <Chip key={m} label={`${m} min before`} active={n.reminderLead === m} onPress={() => set({ reminderLead: m })} />)}
            </Chips>
          </>
        ) : null}
      </Card>

      <Card>
        <Label>Check-ins</Label>
        <ToggleRow label="Daily check-in nudge" detail="One quiet reminder a day. Skipped on days you already checked in." value={n.checkinNudge} onChange={(v) => set({ checkinNudge: v })} last={!n.checkinNudge} />
        {n.checkinNudge ? (
          <Chips>
            {TIMES.map((t) => <Chip key={t} label={t} active={n.checkinTime === t} onPress={() => set({ checkinTime: t })} />)}
          </Chips>
        ) : null}
      </Card>

      <Card>
        <Label>Groups</Label>
        <ToggleRow label="Replies to my posts" value={n.groupReplies} onChange={(v) => set({ groupReplies: v })} />
        <ToggleRow label="Weekly summary" detail="Sunday evening: your week and openings for the week ahead." value={n.weeklySummary} onChange={(v) => set({ weeklySummary: v })} last />
      </Card>

      <Card>
        <Label>Quiet time</Label>
        <ToggleRow
          label="Hold notifications during school hours"
          detail="Nothing arrives between 8 AM and 3 PM on weekdays, except reminders for a session you booked."
          value={n.quietSchoolHours}
          onChange={(v) => set({ quietSchoolHours: v })}
          last
        />
      </Card>

      <Notice icon="eye-off-outline">
        Notifications never say “therapy” or show message text on your lock screen. They read “Staffroom: you have something at 3:30.”
      </Notice>
    </Screen>
  );
}
