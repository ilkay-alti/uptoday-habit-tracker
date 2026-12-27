import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import type { MonthlyCompletionPoint } from '@/domain/chartAnalytics';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii } from '@/theme/tokens';

interface MonthlyBarChartProps {
  data: readonly MonthlyCompletionPoint[];
  accentColor: string;
  currentMonthIndex?: number;
  title?: string;
}

export const MonthlyBarChart = memo(function MonthlyBarChart({
  data,
  accentColor,
  currentMonthIndex = new Date().getMonth(),
  title,
}: MonthlyBarChartProps) {
  const { t, dict } = useI18n();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const maxCount = useMemo(
    () => Math.max(4, ...data.map((d) => d.count)),
    [data]
  );

  const yTicks = useMemo(() => {
    const top = Math.ceil(maxCount / 4) * 4;
    return { top, ticks: [0, Math.round(top / 2), top] };
  }, [maxCount]);

  const peakCount = useMemo(() => Math.max(0, ...data.map((d) => d.count)), [data]);
  const selected = selectedIdx !== null ? data[selectedIdx] : null;

  const chartW = 312;
  const chartH = 136;
  const padL = 26;
  const padR = 6;
  const padT = 10;
  const padB = 22;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const colW = plotW / 12;
  const barW = 11;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        {title ? (
          <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
        ) : <View />}

        {selected ? (
          <View style={[styles.tooltip, { backgroundColor: hexToRgba(accentColor, 0.14) }]}>
            <Text style={[styles.tooltipText, { color: accentColor }]}>
              {dict.monthsShort[selected.monthIndex]}: {selected.count}
            </Text>
          </View>
        ) : (
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            {t('insights.tapBarHint')}
          </Text>
        )}
      </View>

      <Svg width="100%" height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
        {yTicks.ticks.map((tick) => {
          const y = padT + plotH - (tick / yTicks.top) * plotH;
          return (
            <Line
              key={`grid-${tick}`}
              x1={padL}
              y1={y}
              x2={chartW - padR}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          );
        })}

        {yTicks.ticks.map((tick) => {
          const y = padT + plotH - (tick / yTicks.top) * plotH + 3;
          return (
            <SvgText
              key={`ylabel-${tick}`}
              x={padL - 6}
              y={y}
              fill={palette.textMuted}
              fontSize={9.5}
              textAnchor="end"
            >
              {String(tick)}
            </SvgText>
          );
        })}

        {data.map((d, idx) => {
          const cx = padL + idx * colW + colW / 2;
          const x = cx - barW / 2;
          const rawH = yTicks.top > 0 ? (d.count / yTicks.top) * plotH : 0;
          const barH = d.count > 0 ? Math.max(5, rawH) : 2;
          const y = padT + plotH - barH;
          const isHighlighted =
            selectedIdx === idx ||
            (selectedIdx === null &&
              (idx === currentMonthIndex || (d.count > 0 && d.count === peakCount)));

          return (
            <Rect
              key={`bar-${idx}`}
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={4}
              ry={4}
              fill={
                d.count === 0
                  ? hexToRgba(accentColor, 0.12)
                  : hexToRgba(accentColor, isHighlighted ? 1 : 0.55)
              }
            />
          );
        })}

        {data.map((d, idx) => {
          const cx = padL + idx * colW + colW / 2;
          const label = (dict.monthsShort[d.monthIndex] ?? '').slice(0, 3);
          return (
            <SvgText
              key={`xlabel-${idx}`}
              x={cx}
              y={chartH - 5}
              fill={selectedIdx === idx ? palette.textPrimary : palette.textMuted}
              fontSize={8.5}
              textAnchor="middle"
            >
              {label}
            </SvgText>
          );
        })}
      </Svg>

      {/* Transparent hit-targets for tapping each month bar */}
      <View style={styles.hitOverlay}>
        {data.map((d, idx) => (
          <Pressable
            key={`hit-${d.monthIndex}`}
            accessibilityRole="button"
            accessibilityLabel={`${dict.monthsShort[d.monthIndex]} ${d.count}`}
            onPress={() => setSelectedIdx((prev) => (prev === idx ? null : idx))}
            style={styles.hitCol}
          />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
  },
  hint: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11,
  },
  tooltip: {
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  tooltipText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  hitOverlay: {
    position: 'absolute',
    left: 26,
    right: 6,
    top: 28,
    bottom: 0,
    flexDirection: 'row',
  },
  hitCol: {
    flex: 1,
  },
});
