import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useHydrated } from '@/lib/store';
import { c } from '@/lib/theme';

export default function RootLayout() {
  const hydrated = useHydrated();
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? '#EDE7DB' : c.bg }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: c.bg, overflow: 'hidden' }}>
          {hydrated ? (
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
              <Stack.Screen name="call/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
              <Stack.Screen name="rate/[id]" options={{ gestureEnabled: false }} />
              <Stack.Screen name="crisis" options={{ presentation: 'modal' }} />
              <Stack.Screen name="new-post" options={{ presentation: 'modal' }} />
              <Stack.Screen name="report" options={{ presentation: 'modal' }} />
              <Stack.Screen name="checkin" options={{ presentation: 'modal' }} />
            </Stack>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 30, fontWeight: '800', color: c.primary, letterSpacing: -0.5 }}>staffroom</Text>
            </View>
          )}
        </View>
      </View>
    </SafeAreaProvider>
  );
}
