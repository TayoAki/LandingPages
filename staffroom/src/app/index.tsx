import { Redirect } from 'expo-router';

import { hasAccess, useStore } from '@/lib/store';

// Entry gate: decides which flow a person lands in.
export default function Index() {
  const signedIn = useStore((s) => s.signedIn);
  const account = useStore((s) => s.account);
  const sub = useStore((s) => s.sub);
  const companion = useStore((s) => s.companion);
  if (!signedIn || !account) return <Redirect href="/welcome" />;
  if (!companion) return <Redirect href="/meet" />;
  if (!hasAccess(sub)) return <Redirect href="/paywall" />;
  return <Redirect href="/(tabs)" />;
}
