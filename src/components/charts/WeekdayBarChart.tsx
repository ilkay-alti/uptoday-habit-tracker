import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import type { WeekdayStatPoint } from '@/domain/chartAnalytics';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba } from '@/theme/tokens';

interface WeekdayBarChartProps {
  data: readonly WeekdayStatPoint[];
  accentColor: string;
  title?: string;
}

export const WeekdayBarChart = memo(function WeekdayBarChart({
  data,
  accentColor,
  title,
}: WeekdayBarChartProps) {
  const { dict } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const peak = useMemo(() => Math.max(0, ...data.map((d) => d.percent)), [data]);

  const chartW = 280;
  const chartH = 104;
  const padT = 16;
  const padB = 20;
  const plotH = chartH - padT - padB;
  const colW = chartW / 7;
  const barW = 14;

  return (
    <View style={styles.wrap}>
      {title ? (
        <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
      ) : null}

      <Svg width="100%" height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
        {data.map((d, idx) => {
          const cx = idx * colW + colW / 2;
          const x = cx - barW / 2;

          return (
            <Rect
              key={`wd-bg-${d.isoWeekday}`}
              x={x}
              y={padT}
              width={barW}
              height={plotH}
              rx={5}
              ry={5}
              fill={hexToRgba(accentColor, 0.08)}
            />
          );
        })}

        {data.map((d, idx) => {
          const cx = idx * colW + colW / 2;
          const x = cx - barW / 2;
          const h = d.percent > 0 ? Math.max(6, (d.percent / 100) * plotH) : 3;
          const y = padT + plotH - h;
          const isBest = d.percent > 0 && d.percent === peak;

          return (
            <Rect
              key={`wd-bar-${d.isoWeekday}`}
              x={x}
              y={y}
              width={barW}
              height={h}
              rx={5}
              ry={5}
              fill={
                d.percent === 0
                  ? hexToRgba(accentColor, 0.14)
                  : hexToRgba(accentColor, isBest ? 1 : 0.55)
              }
            />
          );
        })}

        {data.map((d, idx) => {
          const cx = idx * colW + colW / 2;
          const isBest = d.percent > 0 && d.percent === peak;
          return (
            <SvgText
              key={`wd-pct-${d.isoWeekday}`}
              x={cx}
              y={11}
              fill={isBest ? palette.textPrimary : palette.textMuted}
              fontSize={9}
              textAnchor="middle"
            >
              {d.percent}%
            </SvgText>
          );
        })}

        {data.map((d, idx) => {
          const cx = idx * colW + colW / 2;
          const letter = dict.weekdaysNarrow[idx] ?? '';
          return (
            <SvgText
              key={`wd-lbl-${d.isoWeekday}`}
              x={cx}
              y={chartH - 4}
              fill={palette.textSecondary}
              fontSize={10}
              textAnchor="middle"
            >
              {letter}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  title: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
  },
});
