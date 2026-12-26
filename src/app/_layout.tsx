import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { SoundPackId } from '@/catalog/shopItems';
import { CelebrationModalHost } from '@/components/gamification/CelebrationModalHost';
import { XpToastOverlay } from '@/components/gamification/XpToastOverlay';
import { initAndMigrateDatabase } from '@/db/client';
import { ensureDatabaseSeeded } from '@/db/seed';
import { hasProAccess } from '@/engine/entitlements';
import { detectDeviceLocale, i18n, initI18n } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import { colors, spacing, typography } from '@/theme/tokens';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: 1000 * 30,
    },
  },
});

initI18n();

export default function RootLayout() {
  const [bootError, setBootError] = useState<string | null>(null);
  const isDbReady = useAppStore((s) => s.isDbReady);
  const setDbReady = useAppStore((s) => s.setDbReady);
  const hydrateProfile = useAppStore((s) => s.hydrateProfile);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        await initAndMigrateDatabase();
        const deviceLocale = detectDeviceLocale();
        const profile = await ensureDatabaseSeeded(deviceLocale);
        if (cancelled) {
          return;
        }
        initI18n(profile.locale);
        hydrateProfile({
          totalXp: profile.totalXp,
          globalLevel: profile.globalLevel,
          coins: profile.coins,
          streakFreezes: profile.streakFreezes,
          isPro: hasProAccess({
            isPro: profile.isPro,
            proExpiresAt: profile.proExpiresAt,
          }),
          proExpiresAt: profile.proExpiresAt,
          activeSoundPack: profile.activeSoundPack as SoundPackId,
          locale: profile.locale,
        });
        setDbReady(true);
      } catch (err) {
        if (!cancelled) {
          const cause =
            err instanceof Error && 'cause' in err && err.cause
              ? ` | cause: ${err.cause instanceof Error ? err.cause.message : String(err.cause)}`
              : '';
          setBootError((err instanceof Error ? err.message : String(err)) + cause);
        }
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [hydrateProfile, setDbReady]);

  if (bootError) {
    return (
      <GestureHandlerRootView style={styles.center}>
        <StatusBar style="light" />
        <Text style={styles.errorTitle}>Database Error</Text>
        <Text style={styles.errorMessage}>{bootError}</Text>
      </GestureHandlerRootView>
    );
  }

  if (!isDbReady) {
    return (
      <GestureHandlerRootView style={styles.center}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={colors.accent} />
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="habit/create"
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen name="habit/[id]" />
            <Stack.Screen
              name="focus/[habitId]"
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen
              name="paywall"
              options={{ presentation: 'modal' }}
            />
          </Stack>
          <XpToastOverlay />
          <CelebrationModalHost />
        </QueryClientProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorTitle: {
    ...typography.h2,
    color: colors.danger,
    marginBottom: spacing.xs,
  },
  errorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
