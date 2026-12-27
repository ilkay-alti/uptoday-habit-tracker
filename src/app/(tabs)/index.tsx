import { router } from 'expo-router';
import { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FloatingXpToast } from '@/components/gamification/FloatingXpToast';
import { TopStatusHud } from '@/components/gamification/TopStatusHud';
import { HabitCard } from '@/components/habit/HabitCard';
import type { HabitLog } from '@/data/types';
import { toDateKey } from '@/domain/dateUtils';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';

// 7x5 decorative matrix for Screen 11 Empty State
const EMPTY_MATRIX_CELLS = Array.from({ length: 35 }, (_, idx) => {
  if (idx === 10) return 'mid';
  if (idx === 16) return 'low';
  if (idx === 18) return 'full';
  return 'off';
});

export default function HomeDashboardScreen() {
  const { t } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const habits = useHabitStore((s) => s.habits);
  const logs = useHabitStore((s) => s.logs);
  const categories = useHabitStore((s) => s.categories);
  const selectedCategoryId = useHabitStore((s) => s.selectedCategoryId);
  const setSelectedCategory = useHabitStore((s) => s.setSelectedCategory);

  const todayKey = toDateKey();

  const logsByHabit = useMemo(() => {
    const map = new Map<string, HabitLog[]>();
    for (const l of logs) {
      const list = map.get(l.habitId) ?? [];
      list.push(l);
      map.set(l.habitId, list);
    }
    return map;
  }, [logs]);

  const filteredHabits = useMemo(() => {
    if (!selectedCategoryId) return habits;
    return habits.filter((h) => (h.categoryIds ?? []).includes(selectedCategoryId));
  }, [habits, selectedCategoryId]);

  if (habits.length === 0) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
        <TopStatusHud />
        <FloatingXpToast />

        <View style={styles.emptyStage}>
          <View
            style={[
              styles.matrixWell,
              {
                backgroundColor: palette.recessed,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.matrixGrid}>
              {EMPTY_MATRIX_CELLS.map((state, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.matrixCell,
                    {
                      backgroundColor:
                        state === 'full'
                          ? palette.accent
                          : state === 'mid'
                            ? hexToRgba(palette.accent, 0.65)
                            : state === 'low'
                              ? hexToRgba(palette.accent, 0.3)
                              : palette.emptyCell,
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          <Text style={[typography.display, styles.emptyTitle, { color: palette.textPrimary }]}>
            {t('home.emptyTitle')}
          </Text>
          <Text style={[typography.body, styles.emptySub, { color: palette.textSecondary }]}>
            {t('home.emptySubtitle')}
          </Text>

          <View style={styles.emptyActions}>
            <Pressable
              onPress={() => router.push('/modals/create-habit')}
              style={({ pressed }) => [
                styles.primaryCta,
                { backgroundColor: palette.accent },
                pressed && { opacity: 0.88 },
              ]}
            >
              <Text style={[styles.primaryCtaText, { color: palette.onAccent }]}>
                {t('home.createFirstCta')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/modals/templates')}
              style={({ pressed }) => [
                styles.secondaryCta,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
                pressed && { opacity: 0.82 },
              ]}
            >
              <Text style={[styles.secondaryCtaText, { color: palette.textPrimary }]}>
                {t('home.browseTemplatesCta')}
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
      <TopStatusHud />
      <FloatingXpToast />

      {/* Flat Underline Category Tabs */}
      <View style={[styles.catBar, { borderBottomColor: palette.borderSubtle }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          <Pressable
            onPress={() => setSelectedCategory(null)}
            style={styles.catTab}
          >
            <Text
              style={[
                styles.catText,
                {
                  color:
                    selectedCategoryId === null ? palette.textPrimary : palette.textSecondary,
                },
              ]}
            >
              {t('common.all')}
            </Text>
            <View
              style={[
                styles.catUnderline,
                {
                  backgroundColor:
                    selectedCategoryId === null ? palette.accent : 'transparent',
                },
              ]}
            />
          </Pressable>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={styles.catTab}
              >
                <Text
                  style={[
                    styles.catText,
                    { color: active ? palette.textPrimary : palette.textSecondary },
                  ]}
                >
                  {cat.name}
                </Text>
                <View
                  style={[
                    styles.catUnderline,
                    { backgroundColor: active ? palette.accent : 'transparent' },
                  ]}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredHabits}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <HabitCard
            habit={item}
            logs={logsByHabit.get(item.id) ?? []}
            todayKey={todayKey}
          />
        )}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  catBar: {
    borderBottomWidth: 1,
  },
  catScroll: {
    paddingHorizontal: spacing.md,
    gap: 20,
  },
  catTab: {
    paddingTop: 4,
    paddingBottom: 0,
    gap: 8,
  },
  catText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13,
  },
  catUnderline: {
    height: 2,
    borderRadius: 1,
    width: '100%',
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.xl,
  },
  emptyStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  matrixWell: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 16,
    marginBottom: spacing.lg,
  },
  matrixGrid: {
    width: 196,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  matrixCell: {
    width: 22,
    height: 22,
    borderRadius: 4,
  },
  emptyTitle: {
    textAlign: 'center',
  },
  emptySub: {
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 270,
  },
  emptyActions: {
    width: '100%',
    gap: 10,
    marginTop: spacing.lg,
  },
  primaryCta: {
    borderRadius: radii.well + 2,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryCtaText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 14.5,
  },
  secondaryCta: {
    borderWidth: 1,
    borderRadius: radii.well + 2,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryCtaText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13.5,
  },
});
