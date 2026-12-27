import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TimeOfDayPoint } from '@/domain/chartAnalytics';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba } from '@/theme/tokens';

interface TimeOfDayChartProps {
  data: readonly TimeOfDayPoint[];
  accentColor: string;
  title?: string;
}

export const TimeOfDayChart = memo(function TimeOfDayChart({
  data,
  accentColor,
  title,
}: TimeOfDayChartProps) {
  const { t } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const peak = useMemo(() => Math.max(0, ...data.map((d) => d.percent)), [data]);

  return (
    <View style={styles.wrap}>
      {title ? (
        <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
      ) : null}

      <View style={styles.grid}>
        {data.map((item) => {
          const isPeak = item.percent > 0 && item.percent === peak;
          return (
            <View key={item.key} style={styles.col}>
              <Text
                style={[
                  styles.pct,
                  { color: isPeak ? palette.textPrimary : palette.textSecondary },
                ]}
              >
                {item.percent}%
              </Text>
              <View style={[styles.track, { backgroundColor: hexToRgba(accentColor, 0.1) }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      height: `${item.percent > 0 ? Math.max(10, item.percent) : 0}%`,
                      backgroundColor: hexToRgba(accentColor, isPeak ? 1 : 0.55),
                    },
                  ]}
                />
              </View>
              <Text style={[styles.label, { color: palette.textSecondary }]} numberOfLines={1}>
                {t(`insights.${item.key}`)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  title: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
    height: 108,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  pct: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  track: {
    flex: 1,
    width: '100%',
    maxWidth: 32,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    borderRadius: 6,
  },
  label: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11,
  },
});
