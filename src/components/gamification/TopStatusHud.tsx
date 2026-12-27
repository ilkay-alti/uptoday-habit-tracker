import { router } from 'expo-router';
import { Calendar, LayoutGrid, List, Plus, Settings } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getLevelProgress } from '@/domain/xpCalculator';
import { useI18n } from '@/i18n';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';

export type DashboardViewMode = 'grid' | 'list' | 'month';

interface TopStatusHudProps {
  title?: string;
  showDate?: boolean;
  showStrip?: boolean;
  viewMode?: DashboardViewMode;
  onChangeViewMode?: (mode: DashboardViewMode) => void;
  showAddButton?: boolean;
}

export const TopStatusHud = memo(function TopStatusHud({
  title,
  showDate = false,
  showStrip = true,
  viewMode,
  onChangeViewMode,
  showAddButton = false,
}: TopStatusHudProps) {
  const { t, dict } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const xp = useGamificationStore((s) => s.xp);
  const freezeTokens = useGamificationStore((s) => s.freezeTokens);

  const progress = getLevelProgress(xp);
  const now = new Date();
  const isoIdx = (now.getDay() + 6) % 7;
  const dateLabel = `${dict.weekdaysUpperShort[isoIdx] ?? ''} ${now.getDate()} ${dict.monthsShort[now.getMonth()] ?? ''}`;

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {showDate ? (
          <Text style={[styles.dateText, { color: palette.textSecondary }]}>
            {dateLabel}
          </Text>
        ) : null}
        <Text style={[typography.display, { color: palette.textPrimary }]}>
          {title ?? dict.app.name}
        </Text>
      </View>

      <View style={styles.right}>
        {showStrip ? (
          <Pressable
            onPress={() => router.push('/(tabs)/vault')}
            style={({ pressed }) => [
              styles.quietPill,
              { backgroundColor: palette.recessed },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Text style={[styles.pillText, { color: palette.textSecondary }]}>
              Lvl {progress.level} · <Text style={{ color: palette.amber }}>❄ {freezeTokens}</Text>
            </Text>
          </Pressable>
        ) : null}

        {viewMode && onChangeViewMode ? (
          <View style={[styles.switcher, { backgroundColor: palette.recessed }]}>
            {(
              [
                ['grid', LayoutGrid, t('home.viewGrid')],
                ['list', List, t('home.viewList')],
                ['month', Calendar, t('home.viewMonth')],
              ] as const
            ).map(([mode, Icon, label]) => {
              const active = viewMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => onChangeViewMode(mode)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.switchBtn,
                    active ? { backgroundColor: palette.active } : null,
                  ]}
                >
                  <Icon
                    size={14}
                    color={active ? palette.textPrimary : palette.textSecondary}
                    strokeWidth={active ? 2.2 : 1.8}
                  />
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <Pressable
          onPress={() => router.push('/settings')}
          hitSlop={6}
          accessibilityLabel={dict.settings.title}
          style={({ pressed }) => [
            styles.iconBtn,
            { backgroundColor: palette.recessed },
            pressed && { opacity: 0.78 },
          ]}
        >
          <Settings size={16} color={palette.textSecondary} strokeWidth={1.9} />
        </Pressable>

        {showAddButton ? (
          <Pressable
            onPress={() => router.push('/modals/create-habit')}
            hitSlop={6}
            accessibilityLabel={t('create.titleNew')}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: palette.accent },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Plus size={18} color={palette.onAccent} strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs + 2,
    gap: spacing.xs,
  },
  left: {
    flexShrink: 1,
  },
  dateText: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 15,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quietPill: {
    height: 32,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  switcher: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.well,
    padding: 3,
    gap: 2,
  },
  switchBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
