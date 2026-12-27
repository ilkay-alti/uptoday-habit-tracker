import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import * as Localization from 'expo-localization';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initDatabase } from '@/data/db';
import { ProgressRepo } from '@/data/repositories/ProgressRepo';
import { resolveLocale } from '@/i18n/core';
import { configureNotifications } from '@/services/notifications';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { typography } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();
void configureNotifications();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
    JetBrainsMono_700Bold,
  });

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const themeId = useSettingsStore((s) => s.theme);
  const palette = getThemePalette(themeId);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const deviceTag = Localization.getLocales()[0]?.languageTag;
        await initDatabase(resolveLocale(deviceTag));
        const [progress, badges] = await Promise.all([
          ProgressRepo.get(),
          ProgressRepo.listBadges(),
        ]);
        if (!active) return;
        useSettingsStore.getState().hydrate(progress);
        useGamificationStore.getState().hydrate(progress, badges);
        useMonetizationStore.getState().hydrate(progress.isPro);
        await useHabitStore.getState().reloadAll();
        if (active) setReady(true);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : String(err));
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (fontsLoaded && ready) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, ready]);

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: palette.canvas }]}>
        <StatusBar style="light" />
        <Text style={[typography.title, { color: palette.coral }]}>Database Error</Text>
        <Text style={[typography.bodySmall, { color: palette.textSecondary, marginTop: 6 }]}>
          {error}
        </Text>
      </View>
    );
  }

  if (!fontsLoaded || !ready) {
    return (
      <View style={[styles.center, { backgroundColor: palette.canvas }]}>
        <StatusBar style="light" />
        <ActivityIndicator color={palette.accent} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: palette.canvas }]}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="habit/[id]" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="modals/create-habit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="modals/templates" options={{ presentation: 'modal' }} />
        <Stack.Screen
          name="modals/miss-reason"
          options={{ presentation: 'transparentModal', animation: 'fade' }}
        />
        <Stack.Screen name="modals/share-card" options={{ presentation: 'modal' }} />
        <Stack.Screen name="modals/paywall" options={{ presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
