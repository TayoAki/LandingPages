import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PostCard } from '@/lib/blocks';
import { GROUP_RULES, groupById, randomHandle } from '@/lib/data';
import { useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { Button, Card, Chip, Chips, CrisisBanner, Empty, Field, H1, H2, IconBadge, IconName, P, Row, Screen, Sheet } from '@/lib/ui';

// Flow 10 (join with an anonymous handle) and Flow 11 (the feed).
export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = groupById(id);
  const joined = useStore((s) => s.joined.includes(id));
  const handle = useStore((s) => s.handle);
  const posts = useStore((s) => s.posts);
  const upvoted = useStore((s) => s.upvoted);
  const reported = useStore((s) => s.reported);
  const blocked = useStore((s) => s.blocked);
  const { joinGroup, leaveGroup, setHandle, toggleUpvote } = useStore.getState();
  const [draft, setDraft] = useState(handle ?? randomHandle());
  const [sort, setSort] = useState<'new' | 'top'>('new');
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
      <Screen
        back
        footer={
          <Button
            label="Agree and join"
            disabled={!valid}
            onPress={() => { setHandle(clean); joinGroup(g.id); }}
          />
        }>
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

  const visible = posts
    .filter((p) => p.groupId === g.id && !reported.includes(p.id) && !blocked.includes(p.author))
    .sort((a, b) => (sort === 'top' ? b.upvotes - a.upvotes : +new Date(b.createdAt) - +new Date(a.createdAt)));

  return (
    <Screen
      back
      title={g.name}
      right={
        <Pressable accessibilityRole="button" accessibilityLabel="Group options" hitSlop={8} onPress={() => setMenu(true)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="ellipsis-horizontal" size={22} color={c.ink} />
        </Pressable>
      }
      footer={<Button icon="create-outline" label="Write a post" onPress={() => router.push({ pathname: '/new-post', params: { groupId: g.id } })} />}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Chips>
          <Chip label="Newest" active={sort === 'new'} onPress={() => setSort('new')} />
          <Chip label="Most support" active={sort === 'top'} onPress={() => setSort('top')} />
        </Chips>
        <Text style={{ fontSize: 13, color: c.sub }}>as {handle}</Text>
      </View>
      {visible.length ? (
        visible.map((p) => (
          <PostCard key={p.id} post={p} upvoted={upvoted.includes(p.id)} onUpvote={() => toggleUpvote(p.id)} onPress={() => router.push(`/post/${p.id}`)} />
        ))
      ) : (
        <Empty icon="chatbubbles-outline" title="Nobody has posted yet" body="Go first. Someone else here is carrying the same thing." />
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
