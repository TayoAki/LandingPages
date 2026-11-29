import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { groupById } from '@/lib/data';
import { useStore } from '@/lib/store';
import { Button, Field, Notice, P, Screen } from '@/lib/ui';

// Rough check for details that could identify a person or school.
const IDENTIFYING = /\b(?:[Mm]rs?|[Mm]s|[Mm]iss|[Dd]r|[Pp]rincipal|[Cc]oach)\.?\s+[A-Z][a-z]+|\b[A-Z][a-z]+\s+(?:Elementary|Middle|High|Academy|School|ISD|USD)\b/;

// Flow 11: write a post.
export default function NewPost() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const g = groupById(groupId);
  const handle = useStore((s) => s.handle);
  const addPost = useStore((s) => s.addPost);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  if (!g) return null;
  const ok = title.trim().length >= 3 && body.trim().length >= 10;
  const risky = IDENTIFYING.test(`${title} ${body}`);

  return (
    <Screen
      close
      title={g.name}
      footer={
        <Button
          label={`Post as ${handle ?? 'Anonymous'}`}
          disabled={!ok}
          onPress={() => {
            const id = addPost(g.id, title.trim(), body.trim());
            router.replace(`/post/${id}`);
          }}
        />
      }>
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={80} placeholder="What is on your mind?" />
      <Field label="Your post" multiline value={body} onChangeText={setBody} placeholder="Say as much or as little as you like." style={{ minHeight: 180 }} />
      {risky ? (
        <Notice icon="alert-circle-outline">
          This looks like it might name a person or a school. Swap it for something general, like “my principal” or “my school”, so nobody can be identified.
        </Notice>
      ) : (
        <P small dim>Leave out names of students, colleagues and schools. Posts are visible to members of this group only.</P>
      )}
    </Screen>
  );
}
