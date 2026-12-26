import { memo, useMemo, useRef, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import type { HabitHeatmapData } from '@/engine/heatmap';
import {
  colors,
  heatmapMetrics,
  heatmapPalettes,
  spacing,
  typography,
  type HeatmapPaletteId,
} from '@/theme/tokens';

interface SkiaHeatmapGridProps {
  heatmap: HabitHeatmapData;
  paletteId: string;
}

const CELL = heatmapMetrics.cellSize;
const GAP = heatmapMetrics.cellGap;
const STEP = CELL + GAP;
const RADIUS = heatmapMetrics.cornerRadius;
const PAD = 3;

export const SkiaHeatmapGrid = memo(function SkiaHeatmapGrid({
  heatmap,
  paletteId,
}: SkiaHeatmapGridProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const hasAutoScrolled = useRef(false);

  const palette =
    heatmapPalettes[paletteId as HeatmapPaletteId] ?? heatmapPalettes.emerald_core;

  const canvasWidth = heatmap.columns * STEP - GAP + PAD * 2;
  const canvasHeight = heatmapMetrics.rows * STEP - GAP + PAD * 2;

  const { visibleCells, todayRect } = useMemo(() => {
    const list: { key: string; x: number; y: number; fill: string }[] = [];
    let foundToday: { x: number; y: number } | null = null;

    for (const cell of heatmap.cells) {
      if (cell.isPadding || !cell.dateKey) {
        continue;
      }
      const x = PAD + cell.col * STEP;
      const y = PAD + cell.row * STEP;
      list.push({
        key: cell.dateKey,
        x,
        y,
        fill: palette.levels[cell.level],
      });
      if (cell.isToday) {
        foundToday = { x, y };
      }
    }

    return { visibleCells: list, todayRect: foundToday };
  }, [heatmap.cells, palette.levels]);

  return (
    <View style={styles.wrapper}>
      <View style={styles.weekdayColumn}>
        <Text style={styles.weekdayLabel}>{t('weekdaysShort.mon')}</Text>
        <Text style={styles.weekdayLabel}>{t('weekdaysShort.wed')}</Text>
        <Text style={styles.weekdayLabel}>{t('weekdaysShort.fri')}</Text>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onContentSizeChange={() => {
          if (!hasAutoScrolled.current && todayRect) {
            hasAutoScrolled.current = true;
            scrollRef.current?.scrollTo({
              x: Math.max(0, todayRect.x - 160),
              animated: false,
            });
          }
        }}
      >
        <View>
          <View style={[styles.monthRow, { width: canvasWidth }]}>
            {heatmap.monthHeaders.map((header) => (
              <Text
                key={header.monthIndex}
                style={[styles.monthLabel, { left: PAD + header.col * STEP }]}
              >
                {t(`monthsShort.${header.monthIndex}`)}
              </Text>
            ))}
          </View>

          <Svg width={canvasWidth} height={canvasHeight}>
            {visibleCells.map((c) => (
              <Rect
                key={c.key}
                x={c.x}
                y={c.y}
                width={CELL}
                height={CELL}
                rx={RADIUS}
                ry={RADIUS}
                fill={c.fill}
              />
            ))}
            {todayRect ? (
              <Rect
                x={todayRect.x - 1}
                y={todayRect.y - 1}
                width={CELL + 2}
                height={CELL + 2}
                rx={RADIUS + 1}
                ry={RADIUS + 1}
                fill="none"
                stroke={colors.heatmapTodayRing}
                strokeWidth={1.5}
              />
            ) : null}
          </Svg>
        </View>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: spacing.xs,
  },
  weekdayColumn: {
    width: 26,
    height: heatmapMetrics.rows * STEP - GAP + PAD * 2,
    justifyContent: 'space-between',
    paddingVertical: 2,
    marginRight: spacing.xxs,
  },
  weekdayLabel: {
    ...typography.micro,
    color: colors.textMuted,
    fontSize: 9,
  },
  scrollContent: {
    paddingRight: spacing.xs,
  },
  monthRow: {
    position: 'relative',
    height: 15,
    marginBottom: 2,
  },
  monthLabel: {
    ...typography.micro,
    position: 'absolute',
    color: colors.textMuted,
    fontSize: 9,
  },
});
