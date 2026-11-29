import { Ionicons } from '@expo/vector-icons';
import { ColorValue } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasAccess, useStore } from '@/lib/store';
import { c } from '@/lib/theme';
import { IconName } from '@/lib/ui';

export default function TabLayout() {
  const signedIn = useStore((s) => s.signedIn && !!s.account);
  const sub = useStore((s) => s.sub);
  const insets = useSafeAreaInsets();
  const companionName = useStore((s) => s.companion?.name ?? 'Home');
  if (!signedIn) return <Redirect href="/welcome" />;
  if (!hasAccess(sub)) return <Redirect href="/paywall" />;

  const icon = (name: IconName, focusedName: IconName) =>
    function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
      return <Ionicons name={focused ? focusedName : name} size={24} color={(color ?? c.faint) as string} />;
    };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.faint,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 62 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6 },
        tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontWeight: '600' },
        sceneStyle: { backgroundColor: c.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: companionName, tabBarIcon: icon('cafe-outline', 'cafe') }} />
      <Tabs.Screen name="therapy" options={{ title: 'Therapy', tabBarIcon: icon('videocam-outline', 'videocam') }} />
      <Tabs.Screen name="groups" options={{ title: 'Groups', tabBarIcon: icon('people-outline', 'people') }} />
      <Tabs.Screen name="tools" options={{ title: 'Tools', tabBarIcon: icon('leaf-outline', 'leaf') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-outline', 'person') }} />
    </Tabs>
  );
}
