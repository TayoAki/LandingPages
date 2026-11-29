import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { REPORT_REASONS } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { ago } from '@/lib/time';
import { Avatar, Button, CrisisBanner, Empty, H2, P, Row, Screen, Sheet, Toast, useToast } from '@/lib/ui';

// Flow 11 (read, support, reply) and the entry point to Flow 12 (report or block).
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = useStore((s) => s.posts.find((p) => p.id === id));
  const handle = useStore((s) => s.handle);
  const upvoted = useStore((s) => s.upvoted.includes(id));
  const reported = useStore((s) => s.reported);
  const blocked = useStore((s) => s.blocked);
  const { toggleUpvote, addReply, block, report } = useStore.getState();
  const [text, setText] = useState('');
  const [target, setTarget] = useState<{ id: string; author: string; kind: 'post' | 'reply' } | null>(null);
  const [confirmBlock, setConfirmBlock] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [safety, setSafety] = useState(false);
  const toast = useToast();
  const closeSafety = () => { setSafety(false); if (reported.includes(id)) router.back(); };
  const closeMenu = () => { setTarget(null); setReporting(false); };
  const sendReport = (reason: string) => {
    const t = target!;
    report(t.id);
    closeMenu();
    if (reason === REPORT_REASONS[0]) setSafety(true);
    // A reported post is hidden, so leave it. A reported reply just disappears from the list.
    if (t.kind === 'post' && reason !== REPORT_REASONS[0]) router.back();
    else toast.show(t.kind === 'post' ? 'Post has been reported' : 'Reply has been reported');
  };

  if (!post || (reported.includes(id) && !safety)) {
    return (
      <Screen back>
        <Empty icon="chatbubble-outline" title="Post not found" body="It may have been removed by a moderator." />
      </Screen>
    );
  }

  const replies = post.replies.filter((r) => !reported.includes(r.id) && !blocked.includes(r.author));
  const more = (t: NonNullable<typeof target>) => (
    <Pressable accessibilityRole="button" accessibilityLabel="More options" hitSlop={10} onPress={() => setTarget(t)} style={{ padding: 4 }}>
      <Ionicons name="ellipsis-horizontal" size={20} color={c.faint} />
    </Pressable>
  );

  const send = () => {
    if (!text.trim()) return;
    addReply(post.id, text.trim());
    setText('');
  };

  return (
    <Screen
      back
      title="Post"
      footer={
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            placeholder={`Reply as ${handle ?? 'Anonymous'}`}
            placeholderTextColor={c.faint}
            accessibilityLabel="Write a reply"
            style={{ flex: 1, minHeight: 48, maxHeight: 120, borderRadius: radius.lg, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: c.ink }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send reply"
            disabled={!text.trim()}
            onPress={send}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', opacity: text.trim() ? 1 : 0.4 }}>
            <Ionicons name="arrow-up" size={22} color="#fff" />
          </Pressable>
        </View>
      }>
      <Toast text={toast.text} />
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Avatar name={post.author} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: c.ink }}>{post.author}</Text>
          <P small dim>{ago(post.createdAt)}</P>
        </View>
        {post.author !== handle ? more({ id: post.id, author: post.author, kind: 'post' }) : null}
      </View>
      <Text style={{ fontSize: 22, lineHeight: 28, fontWeight: '700', color: c.ink }}>{post.title}</Text>
      <P>{post.body}</P>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={upvoted ? 'Remove support' : 'Show support'}
        onPress={() => toggleUpvote(post.id)}
        style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: upvoted ? c.accentSoft : '#F1ECE3' }}>
        <Ionicons name={upvoted ? 'heart' : 'heart-outline'} size={18} color={upvoted ? c.accent : c.sub} />
        <Text style={{ fontSize: 14, fontWeight: '700', color: upvoted ? c.accent : c.sub }}>
          {post.upvotes} {upvoted ? 'including you' : 'sending support'}
        </Text>
      </Pressable>

      <View style={{ height: 1, backgroundColor: c.line }} />
      <H2>
        {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
      </H2>
      {replies.length === 0 ? <P dim>No replies yet. A few kind words go a long way.</P> : null}
      {replies.map((r) => (
        <View key={r.id} style={{ flexDirection: 'row', gap: 10 }}>
          <Avatar name={r.author} size={32} />
          <View style={{ flex: 1, backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, padding: 12, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: c.ink }}>{r.author}</Text>
              <Text style={{ fontSize: 12, color: c.faint, flex: 1 }}>{ago(r.createdAt)}</Text>
              {r.author !== handle ? more({ id: r.id, author: r.author, kind: 'reply' }) : null}
            </View>
            <P style={{ fontSize: 15, lineHeight: 21 }}>{r.body}</P>
          </View>
        </View>
      ))}

      {/* Flow 12: report in two taps (menu, then reason) with a toast, or block. */}
      <Sheet visible={!!target} onClose={closeMenu} title={reporting ? `Why are you reporting this ${target?.kind}?` : undefined}>
        {reporting ? (
          <View>
            {REPORT_REASONS.map((r, i) => (
              <Row key={r} label={r} last={i === REPORT_REASONS.length - 1} onPress={() => sendReport(r)} />
            ))}
          </View>
        ) : (
          <View>
            <Row icon="flag-outline" label={`Report ${target?.kind ?? 'post'}`} detail="Anonymous. A moderator reviews every report" onPress={() => setReporting(true)} />
            <Row
              icon="eye-off-outline"
              label={`Block ${target?.author ?? ''}`}
              detail="You will no longer see anything they write"
              danger
              last
              onPress={() => { setConfirmBlock(target!.author); closeMenu(); }}
            />
          </View>
        )}
      </Sheet>

      <Sheet visible={safety} onClose={closeSafety} title="Thank you for looking out for them">
        <P dim>Safety reports go to the front of the moderator queue. Moderators are not an emergency service. If someone is in immediate danger, call 911 or 988.</P>
        <CrisisBanner />
        <Button kind="secondary" label="Close" onPress={closeSafety} />
      </Sheet>

      <Sheet visible={!!confirmBlock} onClose={() => setConfirmBlock(null)} title={`Block ${confirmBlock}?`}>
        <P dim>Their posts and replies will be hidden from you in every group. They are not told. You can undo this in Profile, Privacy.</P>
        <Button
          kind="danger"
          label="Block"
          onPress={() => {
            const who = confirmBlock!;
            block(who);
            setConfirmBlock(null);
            if (who === post.author) router.back();
            else toast.show(`${who} blocked`);
          }}
        />
        <Button kind="secondary" label="Cancel" onPress={() => setConfirmBlock(null)} />
      </Sheet>
    </Screen>
  );
}
