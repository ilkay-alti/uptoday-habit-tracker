import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import { MonoText } from '@/components/ui/MonoText';
import { computeConsistencyReport } from '@/domain/correlationEngine';
import { getMatrixCells, toDateKey } from '@/domain/dateUtils';
import { calculateHabitTelemetry, computeLedCellState } from '@/domain/streakEngine';
import { useI18n } from '@/i18n';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette, SHARE_CARD_THEMES } from '@/theme/themes';
import {
  fontFamilies,
  hexToRgba,
  radii,
  spacing,
  typography,
  type ShareCardThemeId,
} from '@/theme/tokens';

const CARD_THEMES: readonly ShareCardThemeId[] = ['obsidian', 'carbon', 'chalk'];
const COLS = 24;

export default function ShareStoryCardModal() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const appPalette = getThemePalette(useSettingsStore((s) => s.theme));
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const { habitId } = useLocalSearchParams<{ habitId?: string }>();

  const habits = useHabitStore((s) => s.habits);
  const archivedHabits = useHabitStore((s) => s.archivedHabits);
  const logs = useHabitStore((s) => s.logs);
  const tryShowInterstitial = useMonetizationStore((s) => s.tryShowInterstitial);

  const shotRef = useRef<ComponentRef<typeof View>>(null);
  const [cardThemeId, setCardThemeId] = useState<ShareCardThemeId>('obsidian');
  const [exporting, setExporting] = useState(false);

  const cardTheme = SHARE_CARD_THEMES[cardThemeId];
  const todayKey = toDateKey();
  const year = new Date().getFullYear();

  const scopedHabit = useMemo(
    () =>
      habitId
        ? [...habits, ...archivedHabits].find((h) => h.id === habitId) ?? null
        : null,
    [archivedHabits, habitId, habits]
  );

  const matrix = useMemo(
    () => getMatrixCells(todayKey, COLS, weekStartsOn),
    [todayKey, weekStartsOn]
  );

  const stats = useMemo(() => {
    if (scopedHabit) {
      const hLogs = logs.filter((l) => l.habitId === scopedHabit.id);
      const tel = calculateHabitTelemetry(scopedHabit, hLogs, todayKey);
      const hrs = Math.round(tel.totalValue / 60);
      const highlight =
        scopedHabit.trackingMode === 'DURATION'
          ? `${scopedHabit.title} · ${hrs}h · ${tel.bestStreak}d best streak`
          : `${scopedHabit.title} · ${tel.completedDays} logs · ${tel.bestStreak}d best streak`;
      return {
        activeDays: tel.activeDays,
        consistency: tel.rate30d,
        highlight,
        accent: cardThemeId === 'chalk' ? cardTheme.accent : scopedHabit.color,
      };
    }

    const report = computeConsistencyReport(habits, logs, 365, todayKey);
    const topHabit = habits[0];
    let highlight = `${habits.length} habits · ${Math.round(report.totalMinutesLogged / 60)}h logged`;
    if (topHabit) {
      const tel = calculateHabitTelemetry(
        topHabit,
        logs.filter((l) => l.habitId === topHabit.id),
        todayKey
      );
      highlight = `${topHabit.title} · ${Math.round(report.totalMinutesLogged / 60)}h · ${tel.bestStreak}d best streak`;
    }
    return {
      activeDays: report.activeDays,
      consistency: report.scorePercent,
      highlight,
      accent: cardTheme.accent,
    };
  }, [cardTheme.accent, cardThemeId, habits, logs, scopedHabit, todayKey]);

  const cellOpacityByDate = useMemo(() => {
    const out = new Map<string, number>();
    if (scopedHabit) {
      const map = new Map(
        logs.filter((l) => l.habitId === scopedHabit.id).map((l) => [l.date, l])
      );
      for (const c of matrix.cells) {
        if (c.isFuture) {
          out.set(c.date, 0);
          continue;
        }
        const st = computeLedCellState(scopedHabit, map.get(c.date));
        out.set(c.date, st.kind === 'LIT' ? st.opacity : 0);
      }
      return out;
    }

    const countByDate = new Map<string, number>();
    for (const l of logs) {
      if (l.status === 'DONE' || l.status === 'FROZEN') {
        countByDate.set(l.date, (countByDate.get(l.date) ?? 0) + 1);
      }
    }
    const denom = Math.max(1, habits.length);
    for (const c of matrix.cells) {
      if (c.isFuture) {
        out.set(c.date, 0);
        continue;
      }
      const ratio = (countByDate.get(c.date) ?? 0) / denom;
      out.set(c.date, ratio >= 0.8 ? 1 : ratio >= 0.45 ? 0.65 : ratio > 0 ? 0.3 : 0);
    }
    return out;
  }, [habits.length, logs, matrix.cells, scopedHabit]);

  const handleExport = async () => {
    setExporting(true);
    try {
      if (Platform.OS === 'web') {
        await Share.share({
          message: `PulseGrid ${year}: ${stats.activeDays} active days · ${stats.consistency}% consistency`,
        });
      } else {
        const uri = await captureRef(shotRef, { format: 'png', quality: 1 });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, { mimeType: 'image/png' });
        } else {
          await Share.share({ url: uri });
        }
      }
      await tryShowInterstitial('share_complete');
    } catch {
      Alert.alert(t('share.error'));
    } finally {
      setExporting(false);
    }
  };

  const cellSize = 7;
  const gap = 2.5;
  const step = cellSize + gap;
  const svgW = COLS * step - gap;
  const svgH = 7 * step - gap;

  return (
    <View style={[styles.root, { backgroundColor: appPalette.canvas }]}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(14, insets.top), borderBottomColor: appPalette.borderSubtle },
        ]}
      >
        <Text style={[typography.title, { color: appPalette.textPrimary }]}>
          {t('share.title')}
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Text style={[styles.doneText, { color: appPalette.accent }]}>
            {t('common.done')}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Capturable 9:16 Story Card */}
        <View
          ref={shotRef}
          collapsable={false}
          style={[
            styles.storyFrame,
            { backgroundColor: cardTheme.cardBg, borderColor: cardTheme.border },
          ]}
        >
          <View style={styles.storyTop}>
            <MonoText variant="label" style={{ color: cardTheme.textSecondary }}>
              {t('share.wrappedHeader', { year })}
            </MonoText>
            <Text style={[styles.storyBig, { color: cardTheme.textPrimary }]}>
              {t('share.activeDays', { count: stats.activeDays })}
            </Text>
            <MonoText variant="medium" style={{ color: stats.accent }}>
              {t('share.consistency', { percent: stats.consistency })}
            </MonoText>
          </View>

          <View
            style={[
              styles.matrixWell,
              { backgroundColor: cardTheme.bg, borderColor: cardTheme.border },
            ]}
          >
            <Svg width={svgW} height={svgH}>
              {matrix.cells.map((cell) => {
                const op = cellOpacityByDate.get(cell.date) ?? 0;
                return (
                  <Rect
                    key={cell.date}
                    x={cell.col * step}
                    y={cell.row * step}
                    width={cellSize}
                    height={cellSize}
                    rx={2}
                    ry={2}
                    fill={op > 0 ? hexToRgba(stats.accent, op) : cardTheme.emptyCell}
                  />
                );
              })}
            </Svg>
          </View>

          <View style={styles.storyBottom}>
            <View
              style={[
                styles.highlightPill,
                { backgroundColor: cardTheme.bg, borderColor: cardTheme.border },
              ]}
            >
              <MonoText
                variant="small"
                style={{ color: cardTheme.textPrimary, fontSize: 10.5 }}
                numberOfLines={1}
              >
                {stats.highlight}
              </MonoText>
            </View>

            <View style={styles.footerMeta}>
              <MonoText variant="label" style={{ color: cardTheme.textSecondary, fontSize: 9.5 }}>
                {t('share.footerDomain')}
              </MonoText>
              <MonoText variant="label" style={{ color: cardTheme.textSecondary, fontSize: 9.5 }}>
                {t('app.tagline')}
              </MonoText>
            </View>
          </View>
        </View>

        {/* Obsidian / Carbon / Chalk Theme Switcher */}
        <View
          style={[
            styles.themeBar,
            { backgroundColor: appPalette.surface, borderColor: appPalette.border },
          ]}
        >
          {CARD_THEMES.map((tid) => {
            const active = cardThemeId === tid;
            const labelKey =
              tid === 'obsidian'
                ? 'share.themeObsidian'
                : tid === 'carbon'
                  ? 'share.themeCarbon'
                  : 'share.themeChalk';
            return (
              <Pressable
                key={tid}
                onPress={() => setCardThemeId(tid)}
                style={[
                  styles.themeBtn,
                  active && {
                    backgroundColor: appPalette.active,
                    borderColor: appPalette.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <MonoText
                  variant="small"
                  style={{ color: active ? appPalette.textPrimary : appPalette.textSecondary }}
                >
                  {t(labelKey)}
                </MonoText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View
        style={[
          styles.stickyFooter,
          {
            backgroundColor: appPalette.canvas,
            borderTopColor: appPalette.borderSubtle,
            paddingBottom: Math.max(14, insets.bottom),
          },
        ]}
      >
        <Pressable
          disabled={exporting}
          onPress={() => {
            void handleExport();
          }}
          style={({ pressed }) => [
            styles.ctaBtn,
            { backgroundColor: appPalette.accent, opacity: pressed || exporting ? 0.85 : 1 },
          ]}
        >
          <Text style={[styles.ctaText, { color: appPalette.onAccent }]}>
            {t('share.cta')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  doneText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
  },
  scroll: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.lg,
  },
  storyFrame: {
    width: '100%',
    maxWidth: 300,
    aspectRatio: 9 / 15.5,
    borderWidth: 1,
    borderRadius: 14,
    padding: 20,
    justifyContent: 'space-between',
  },
  storyTop: {
    gap: 5,
  },
  storyBig: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  matrixWell: {
    borderWidth: 1,
    borderRadius: radii.well + 2,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyBottom: {
    gap: 10,
  },
  highlightPill: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  footerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  themeBar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 260,
    borderWidth: 1,
    borderRadius: radii.well + 2,
    padding: 4,
    gap: 4,
  },
  themeBtn: {
    flex: 1,
    borderRadius: 5,
    paddingVertical: 8,
    alignItems: 'center',
  },
  stickyFooter: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
  },
  ctaBtn: {
    borderRadius: radii.well + 2,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 14.5,
  },
});
