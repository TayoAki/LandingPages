import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DEMO_MODE, SESSION_MINUTES } from './config';
import { Exercise, Therapist, therapistById } from './data';
import { Post, Session } from './store';
import { c, radius } from './theme';
import { ago, dayLabel, timeLabel, whenLabel } from './time';
import { Avatar, Button, Card, Chip, Chips, IconBadge, IconName, P } from './ui';

// Composite pieces shared by more than one screen.

export function canJoin(start: string) {
  if (DEMO_MODE) return true;
  const diff = new Date(start).getTime() - Date.now();
  return diff < 5 * 60_000 && diff > -SESSION_MINUTES * 60_000;
}

export function SessionCard({ session }: { session: Session }) {
  const t = therapistById(session.therapistId);
  if (!t) return null;
  return (
    <Card tint={c.primary} style={{ borderRadius: radius.lg, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Avatar name={t.name} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#CFE3D9', fontSize: 13, fontWeight: '600' }}>
            {SESSION_MINUTES} min video session
          </Text>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>{whenLabel(session.start)}</Text>
          <Text style={{ color: '#CFE3D9', fontSize: 14 }}>
            with {t.name}, {t.credential}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {canJoin(session.start) ? (
          <Button small kind="light" icon="videocam" label="Join" style={{ flex: 1 }} onPress={() => router.push(`/call/${session.id}`)} />
        ) : null}
        <Button
          small
          kind="outlineLight"
          label="Details"
          style={{ flex: 1 }}
          onPress={() => router.push(`/session/${session.id}`)}
        />
      </View>
    </Card>
  );
}

export function TherapistCard({ t, next, onPress }: { t: Therapist; next: Date | null; onPress: () => void }) {
  const today = next && dayLabel(next) === 'Today';
  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Avatar name={t.name} size={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: c.ink }}>{t.name}</Text>
          <P small dim>
            {t.credential} · {t.years} years{t.formerTeacher ? ' · Former teacher' : ''}
          </P>
          <Text style={{ fontSize: 14, marginTop: 2, color: c.ink }}>
            {next ? (
              <>
                Next: <Text style={{ fontWeight: '700', color: today ? c.primary : c.ink }}>{dayLabel(next)}, {timeLabel(next)}</Text>
              </>
            ) : (
              'No openings this week'
            )}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={c.faint} style={{ alignSelf: 'center' }} />
      </View>
      <Chips>
        {t.specialties.map((s) => <Chip key={s} small label={s} />)}
      </Chips>
    </Card>
  );
}

export function SlotGrid({ slots, selected, onSelect, highlight }: { slots: Date[]; selected?: string; onSelect: (iso: string) => void; highlight?: (d: Date) => boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {slots.map((s) => {
        const iso = s.toISOString();
        const on = selected === iso;
        const fits = highlight?.(s);
        return (
          <Pressable
            key={iso}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(iso)}
            style={{
              width: '31.5%', minHeight: 48, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center',
              backgroundColor: on ? c.primary : fits ? c.sunSoft : c.surface, borderWidth: 1.5, borderColor: on ? c.primary : fits ? c.sun : c.line,
            }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: on ? '#fff' : c.ink }}>{timeLabel(s)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function DayStrip({ offset, onChange, days = 7 }: { offset: number; onChange: (n: number) => void; days?: number }) {
  const [base] = useState(() => Date.now());
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {Array.from({ length: days }, (_, i) => {
        const d = new Date(base + i * 86_400_000);
        const on = i === offset;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={dayLabel(d)}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(i)}
            style={{ flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center', backgroundColor: on ? c.primary : c.surface, borderWidth: 1, borderColor: on ? c.primary : c.line }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: on ? '#CFE3D9' : c.faint }}>
              {i === 0 ? 'TODAY' : d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
            </Text>
            <Text style={{ fontSize: 17, fontWeight: '700', color: on ? '#fff' : c.ink }}>{d.getDate()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ExerciseCard({ e, compact }: { e: Exercise; compact?: boolean }) {
  return (
    <Card onPress={() => router.push(`/exercise/${e.id}`)} style={compact ? { width: 190 } : undefined}>
      <View style={{ flexDirection: compact ? 'column' : 'row', gap: 12, alignItems: compact ? 'flex-start' : 'center' }}>
        <IconBadge icon={e.icon as IconName} tint={e.tint} />
        <View style={{ flex: compact ? undefined : 1, gap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{e.title}</Text>
          <P small dim>{compact ? `${e.minutes} min` : e.situation}</P>
        </View>
        {compact ? null : <Text style={{ fontSize: 13, fontWeight: '700', color: c.sub }}>{e.minutes} min</Text>}
      </View>
    </Card>
  );
}

export function PostCard({ post, upvoted, onUpvote, onPress }: { post: Post; upvoted: boolean; onUpvote: () => void; onPress: () => void }) {
  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Avatar name={post.author} size={32} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.ink }}>{post.author}</Text>
          <P small dim>{ago(post.createdAt)}</P>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={upvoted ? 'Remove support' : 'Show support'}
          hitSlop={8}
          onPress={onUpvote}
          style={{ flexDirection: 'row', gap: 5, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: upvoted ? c.accentSoft : '#F1ECE3' }}>
          <Ionicons name={upvoted ? 'heart' : 'heart-outline'} size={16} color={upvoted ? c.accent : c.sub} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: upvoted ? c.accent : c.sub }}>{post.upvotes}</Text>
        </Pressable>
      </View>
      <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{post.title}</Text>
      <P small dim style={{ fontSize: 14, lineHeight: 20 }}>
        {post.body.length > 130 ? `${post.body.slice(0, 130).trim()}…` : post.body}
      </P>
      <P small dim>
        {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
      </P>
    </Card>
  );
}
