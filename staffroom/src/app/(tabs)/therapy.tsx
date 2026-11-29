import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { SessionCard, TherapistCard } from '@/lib/blocks';
import { INCLUDED_SESSIONS } from '@/lib/config';
import { LANGUAGES, SPECIALTIES, therapistById, therapists } from '@/lib/data';
import { sessionsLeft, upcomingSessions, useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { dayLabel, nextSlot, whenLabel } from '@/lib/time';
import { Button, Card, Chip, Chips, CrisisBanner, Empty, H1, H2, Option, P, Row, Screen, Sheet } from '@/lib/ui';

// Flow 5: find a therapist. Browse, filter by specialty, see who is free today.
export default function Therapy() {
  const sessions = useStore((s) => s.sessions);
  const upcoming = upcomingSessions(sessions);
  const past = sessions.filter((s) => s.status !== 'upcoming').sort((a, b) => +new Date(b.start) - +new Date(a.start));
  const taken = upcoming.map((s) => s.start);
  const [filters, setFilters] = useState<string[]>([]);
  const [draft, setDraft] = useState<string[]>([]);
  const [sheet, setSheet] = useState(false);
  const [todayOnly, setTodayOnly] = useState(false);
  const [language, setLanguage] = useState('English');
  const [langSheet, setLangSheet] = useState(false);
  const [teacherOnly, setTeacherOnly] = useState(false);

  const list = therapists
      .map((t) => ({ t, next: nextSlot(t.id, taken) }))
      .filter(({ t, next }) => {
        if (filters.length && !filters.some((f) => t.specialties.includes(f))) return false;
        if (teacherOnly && !t.formerTeacher) return false;
        if (!t.languages.includes(language)) return false;
        if (todayOnly && !(next && dayLabel(next) === 'Today')) return false;
        return true;
      })
    .sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity));

  const clear = () => { setFilters([]); setTodayOnly(false); setTeacherOnly(false); setLanguage('English'); };

  return (
    <Screen>
      <View style={{ marginTop: 8, gap: 4 }}>
        <H1>Therapy</H1>
        <P dim>
          {sessionsLeft(sessions)} of {INCLUDED_SESSIONS} sessions left this month
        </P>
      </View>

      {upcoming.length ? (
        <View style={{ gap: 10 }}>
          <H2>Upcoming</H2>
          {upcoming.map((s) => <SessionCard key={s.id} session={s} />)}
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <H2>Pick a therapist</H2>
        <Chips>
          <Chip
            icon="options-outline"
            label={filters.length ? `${filters.length} ${filters.length === 1 ? 'specialty' : 'specialties'}` : 'Specialty'}
            active={filters.length > 0}
            onPress={() => { setDraft(filters); setSheet(true); }}
          />
          <Chip icon="language-outline" label={language} active={language !== 'English'} onPress={() => setLangSheet(true)} />
          <Chip label="Free today" active={todayOnly} onPress={() => setTodayOnly(!todayOnly)} />
          <Chip label="Former teacher" active={teacherOnly} onPress={() => setTeacherOnly(!teacherOnly)} />
        </Chips>
        {list.length ? (
          list.map(({ t, next }) => <TherapistCard key={t.id} t={t} next={next} onPress={() => router.push(`/therapist/${t.id}`)} />)
        ) : (
          <Empty icon="search-outline" title="No one matches those filters" body="Try removing a filter to see more therapists." action={<Button small kind="secondary" label="Clear filters" onPress={clear} />} />
        )}
      </View>

      {past.length ? (
        <Card>
          <H2>Past sessions</H2>
          <View>
            {past.map((s, i) => {
              const t = therapistById(s.therapistId);
              return (
                <Row
                  key={s.id}
                  last={i === past.length - 1}
                  label={t?.name ?? 'Therapist'}
                  detail={`${whenLabel(s.start)} · ${s.status === 'canceled' ? 'Canceled' : s.rating ? 'Rated' : 'Completed'}`}
                  onPress={() => router.push(`/session/${s.id}`)}
                />
              );
            })}
          </View>
        </Card>
      ) : null}

      <CrisisBanner />

      <Sheet visible={langSheet} onClose={() => setLangSheet(false)} title="Language">
        <View style={{ gap: 8 }}>
          {LANGUAGES.map((l) => (
            <Option key={l} label={l} selected={language === l} onPress={() => { setLanguage(l); setLangSheet(false); }} />
          ))}
        </View>
      </Sheet>

      <Sheet visible={sheet} onClose={() => setSheet(false)} title="Specialties">
        <View style={{ gap: 8 }}>
          {SPECIALTIES.map((s) => (
            <Option key={s} multi label={s} selected={draft.includes(s)} onPress={() => setDraft(draft.includes(s) ? draft.filter((x) => x !== s) : [...draft, s])} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Button kind="ghost" label="Clear" onPress={() => setDraft([])} />
          <Button label="Show therapists" style={{ flex: 1 }} onPress={() => { setFilters(draft); setSheet(false); }} />
        </View>
        <Text style={{ fontSize: 12, color: c.faint, textAlign: 'center' }}>Every therapist is licensed and works with educators.</Text>
      </Sheet>
    </Screen>
  );
}
