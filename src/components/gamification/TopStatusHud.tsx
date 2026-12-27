import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getLevelProgress } from '@/domain/xpCalculator';
import { useI18n } from '@/i18n';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { MonoText } from '@/components/ui/MonoText';

interface TopStatusHudProps {
  title?: string;
  showDate?: boolean;
  showStrip?: boolean;
}

export const TopStatusHud = memo(function TopStatusHud({
  title,
  showDate = true,
  showStrip = true,
}: TopStatusHudProps) {
  const { dict } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const xp = useGamificationStore((s) => s.xp);
  const freezeTokens = useGamificationStore((s) => s.freezeTokens);
  const coins = useGamificationStore((s) => s.coins);

  const progress = getLevelProgress(xp);
  const now = new Date();
  const isoIdx = (now.getDay() + 6) % 7;
  const dateLabel = `${dict.weekdaysUpperShort[isoIdx] ?? ''} ${now.getDate()} ${dict.monthsShort[now.getMonth()] ?? ''}`;

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {showDate ? (
          <MonoText variant="label" style={{ color: palette.textSecondary }}>
            {dateLabel}
          </MonoText>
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
              styles.hudStrip,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={styles.lvlBlock}>
              <Text style={[styles.lvlText, { color: palette.textPrimary }]}>
                LVL {String(progress.level).padStart(2, '0')}
              </Text>
              <View style={[styles.lvlBar, { backgroundColor: palette.emptyCell }]}>
                <View
                  style={[
                    styles.lvlFill,
                    {
                      width: `${Math.max(8, Math.round(progress.ratio * 100))}%`,
                      backgroundColor: palette.accent,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={[styles.sep, { backgroundColor: palette.border }]} />
            <Text style={[styles.statText, { color: palette.amber }]}>
              ❄ {freezeTokens}
            </Text>

            <View style={[styles.sep, { backgroundColor: palette.border }]} />
            <Text style={[styles.statText, { color: palette.coin }]}>
              ◈ {coins}
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => router.push('/settings')}
          hitSlop={6}
          accessibilityLabel={dict.settings.title}
          style={({ pressed }) => [
            styles.gearBtn,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
            pressed && { opacity: 0.78 },
          ]}
        >
          <Settings size={16} color={palette.textSecondary} strokeWidth={1.9} />
        </Pressable>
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
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  hudStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    borderRadius: radii.well,
    borderWidth: 1,
    paddingHorizontal: 9,
    gap: 8,
  },
  lvlBlock: {
    gap: 2,
  },
  lvlText: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 9.5,
    lineHeight: 11,
    fontVariant: ['tabular-nums'],
  },
  lvlBar: {
    width: 36,
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  lvlFill: {
    height: '100%',
  },
  sep: {
    width: 1,
    height: 14,
  },
  statText: {
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  gearBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.well,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
