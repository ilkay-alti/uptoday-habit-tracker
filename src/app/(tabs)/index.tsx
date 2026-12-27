import { router } from 'expo-router';
import { useMemo, useState } from 'react';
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
import {
  TopStatusHud,
  type DashboardViewMode,
} from '@/components/gamification/TopStatusHud';
import { CompactHabitRow } from '@/components/habit/CompactHabitRow';
import { HabitCard } from '@/components/habit/HabitCard';
import { MonthHabitTile } from '@/components/habit/MonthHabitTile';
import type { Habit, HabitLog } from '@/data/types';
import { toDateKey } from '@/domain/dateUtils';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';

const EMPTY_MATRIX_CELLS = Array.from({ length: 35 }, (_, idx) => {
  if (idx === 10 || idx === 24) return 'mid';
  if (idx === 16 || idx === 20) return 'low';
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

  const [viewMode, setViewMode] = useState<DashboardViewMode>('grid');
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
          <View style={[styles.emptyCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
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
                            ? hexToRgba(palette.accent, 0.52)
                            : state === 'low'
                              ? hexToRgba(palette.accent, 0.3)
                              : hexToRgba(palette.accent, 0.12),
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
                { backgroundColor: palette.surface, borderColor: palette.border },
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

  const renderHabitItem = ({ item }: { item: Habit }) => {
    const hLogs = logsByHabit.get(item.id) ?? [];
    if (viewMode === 'list') {
      return <CompactHabitRow habit={item} logs={hLogs} todayKey={todayKey} />;
    }
    if (viewMode === 'month') {
      return <MonthHabitTile habit={item} logs={hLogs} todayKey={todayKey} />;
    }
    return <HabitCard habit={item} logs={hLogs} todayKey={todayKey} />;
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
      <TopStatusHud
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
      />
      <FloatingXpToast />

      {/* Quiet Category Pill Filter */}
      <View style={styles.catBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          <Pressable
            onPress={() => setSelectedCategory(null)}
            style={[
              styles.catPill,
              {
                backgroundColor:
                  selectedCategoryId === null ? palette.active : palette.surface,
              },
            ]}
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
          </Pressable>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.catPill,
                  { backgroundColor: active ? palette.active : palette.surface },
                ]}
              >
                <Text
                  style={[
                    styles.catText,
                    { color: active ? palette.textPrimary : palette.textSecondary },
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        style={styles.list}
        key={viewMode}
        data={filteredHabits}
        numColumns={viewMode === 'month' ? 2 : 1}
        columnWrapperStyle={viewMode === 'month' ? styles.monthRow : undefined}
        keyExtractor={(item) => item.id}
        renderItem={renderHabitItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => (
          <View style={{ height: viewMode === 'list' ? 8 : spacing.sm }} />
        )}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  catBarWrap: {
    height: 46,
    flexShrink: 0,
    justifyContent: 'center',
  },
  catScroll: {
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: 8,
  },
  list: {
    flex: 1,
  },
  catPill: {
    borderRadius: radii.pill,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  catText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12.5,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingTop: 6,
    paddingBottom: spacing.xl,
  },
  monthRow: {
    gap: spacing.sm,
  },
  emptyStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 18,
    marginBottom: spacing.lg,
  },
  matrixGrid: {
    width: 158,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  matrixCell: {
    width: 18,
    height: 18,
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
