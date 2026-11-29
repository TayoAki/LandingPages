import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { PostCard } from '@/lib/blocks';
import { GROUP_RULES, groupById, randomHandle } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c, radius } from '@/lib/theme';
import { ago } from '@/lib/time';
import { Avatar, Button, Card, Chip, Chips, CrisisBanner, Empty, Field, H1, H2, IconBadge, IconName, P, Row, Screen, Sheet } from '@/lib/ui';

// Flow 10 (join with an anonymous handle) and Flow 11 (forum feed and live chat).
export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = groupById(id);
  const joined = useStore((s) => s.joined.includes(id));
  const handle = useStore((s) => s.handle);
  const posts = useStore((s) => s.posts);
  const chat = useStore((s) => s.chat[id] ?? EMPTY);
  const upvoted = useStore((s) => s.upvoted);
  const reported = useStore((s) => s.reported);
  const blocked = useStore((s) => s.blocked);
  const { joinGroup, leaveGroup, setHandle, toggleUpvote, sendChat } = useStore.getState();
  const [draft, setDraft] = useState(handle ?? randomHandle());
  const [tab, setTab] = useState<'forum' | 'chat'>('forum');
  const [sort, setSort] = useState<'new' | 'top'>('new');
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [menu, setMenu] = useState(false);

  if (!g) {
    return (
      <Screen back>
        <Empty icon="people-outline" title="Group not found" body="It may have been closed." />
      </Screen>
    );
  }

  if (!joined) {
    const clean = draft.trim();
    const looksReal = /\s/.test(clean) || /@/.test(clean);
    const valid = clean.length >= 3 && clean.length <= 20 && !looksReal;
    return (
      <Screen back footer={<Button label="Agree and join" disabled={!valid} onPress={() => { setHandle(clean); joinGroup(g.id); }} />}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <IconBadge icon={g.icon as IconName} tint={g.tint} size={72} />
          <H1 style={{ textAlign: 'center' }}>{g.name}</H1>
          <P dim style={{ textAlign: 'center' }}>
            {g.blurb} {g.members.toLocaleString()} teachers.
          </P>
        </View>
        <Card>
          <H2>{handle ? 'You will post as' : 'Choose your anonymous name'}</H2>
          {handle ? (
            <P style={{ fontWeight: '700' }}>{handle}</P>
          ) : (
            <>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Field
                    value={draft}
                    onChangeText={setDraft}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={20}
                    accessibilityLabel="Anonymous name"
                    error={clean.length && !valid ? (looksReal ? 'No spaces or email addresses, so it cannot be your real name' : 'Use 3 to 20 characters') : undefined}
                  />
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Suggest another name" onPress={() => setDraft(randomHandle())} style={{ width: 52, height: 52, borderRadius: 16, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="shuffle" size={22} color={c.ink} />
                </Pressable>
              </View>
              <P small dim>This is the only name anyone sees. It is used in every group you join.</P>
            </>
          )}
        </Card>
        <Card>
          <H2>Group agreements</H2>
          {GROUP_RULES.map((r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <Ionicons name="checkmark-circle" size={20} color={c.primary} />
              <P style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{r}</P>
            </View>
          ))}
        </Card>
        <P small dim style={{ textAlign: 'center' }}>Groups are peer support, moderated by Staffroom. They are not therapy.</P>
      </Screen>
    );
  }

  const q = query.trim().toLowerCase();
  const visible = posts
    .filter((p) => p.groupId === g.id && !reported.includes(p.id) && !blocked.includes(p.author))
    .filter((p) => !q || `${p.title} ${p.body}`.toLowerCase().includes(q))
    .sort((a, b) => (sort === 'top' ? b.upvotes - a.upvotes : +new Date(b.createdAt) - +new Date(a.createdAt)));
  const messages = chat.filter((m) => !blocked.includes(m.author));

  const send = () => {
    if (!message.trim()) return;
    sendChat(g.id, message.trim());
    setMessage('');
  };

  return (
    <Screen
      back
      title={g.name}
      right={
        <Pressable accessibilityRole="button" accessibilityLabel="Group options" hitSlop={8} onPress={() => setMenu(true)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="ellipsis-horizontal" size={22} color={c.ink} />
        </Pressable>
      }
      footer={
        tab === 'forum' ? (
          <Button icon="create-outline" label="Write a post" onPress={() => router.push({ pathname: '/new-post', params: { groupId: g.id } })} />
        ) : (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <TextInput
              value={message}
              onChangeText={setMessage}
              onSubmitEditing={send}
              placeholder={`Say something as ${handle}`}
              placeholderTextColor={c.faint}
              accessibilityLabel="Chat message"
              style={{ flex: 1, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16, fontSize: 16, color: c.ink }}
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!message.trim()} onPress={send} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', opacity: message.trim() ? 1 : 0.4 }}>
              <Ionicons name="arrow-up" size={22} color="#fff" />
            </Pressable>
          </View>
        )
      }>
      <View style={{ flexDirection: 'row', backgroundColor: '#EFE9DD', borderRadius: radius.pill, padding: 4 }}>
        {(['forum', 'chat'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={{ flex: 1, paddingVertical: 9, borderRadius: radius.pill, alignItems: 'center', backgroundColor: tab === k ? c.surface : 'transparent' }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: tab === k ? c.ink : c.sub }}>{k === 'forum' ? 'Forum' : 'Live chat'}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'forum' ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: radius.pill, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 14 }}>
            <Ionicons name="search" size={18} color={c.faint} />
            <TextInput value={query} onChangeText={setQuery} placeholder="Search posts" placeholderTextColor={c.faint} accessibilityLabel="Search posts" style={{ flex: 1, fontSize: 16, color: c.ink, height: 44 }} />
            {query ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8} onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={c.faint} />
              </Pressable>
            ) : null}
          </View>
          <Chips>
            <Chip label="New" active={sort === 'new'} onPress={() => setSort('new')} />
            <Chip label="Most support" active={sort === 'top'} onPress={() => setSort('top')} />
          </Chips>
          {visible.length ? (
            visible.map((p) => (
              <PostCard key={p.id} post={p} upvoted={upvoted.includes(p.id)} onUpvote={() => toggleUpvote(p.id)} onPress={() => router.push(`/post/${p.id}`)} />
            ))
          ) : q ? (
            <Empty icon="search-outline" title="Nothing matches that" body="Try a different word, or write the post you were looking for." />
          ) : (
            <Empty icon="chatbubbles-outline" title="Nobody has posted yet" body="Go first. Someone else here is carrying the same thing." />
          )}
        </>
      ) : (
        <>
          {messages.length === 0 ? <Empty icon="chatbubble-ellipses-outline" title="Quiet right now" body="Say hello. Chat is for quick back-and-forth, the forum is for longer posts." /> : null}
          {messages.map((m) => {
            const mine = m.author === handle;
            return (
              <View key={m.id} style={{ flexDirection: 'row', gap: 8, justifyContent: mine ? 'flex-end' : 'flex-start' }}>
                {mine ? null : <Avatar name={m.author} size={28} />}
                <View style={{ maxWidth: '80%', backgroundColor: mine ? c.primary : c.surface, borderWidth: mine ? 0 : 1, borderColor: c.line, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, gap: 2 }}>
                  {mine ? null : <Text style={{ fontSize: 12, fontWeight: '700', color: c.sub }}>{m.author} · {ago(m.createdAt)}</Text>}
                  <Text style={{ fontSize: 15, lineHeight: 21, color: mine ? '#fff' : c.ink }}>{m.body}</Text>
                </View>
              </View>
            );
          })}
        </>
      )}
      <CrisisBanner />

      <Sheet visible={menu} onClose={() => setMenu(false)} title={g.name}>
        <View>
          <Row icon="document-text-outline" label="Group agreements" detail={GROUP_RULES[0]} />
          <Row icon="eye-off-outline" label="Blocked members" onPress={() => { setMenu(false); router.push('/privacy'); }} />
          <Row icon="exit-outline" label="Leave group" danger last onPress={() => { setMenu(false); leaveGroup(g.id); router.back(); }} />
        </View>
      </Sheet>
    </Screen>
  );
}

const EMPTY: never[] = [];
