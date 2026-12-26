import { BlurMask, Canvas, Path, RoundedRect, Skia, type SkPath } from '@shopify/react-native-skia';
import { memo, useMemo, useRef, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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

  const { levelPaths, todayRect } = useMemo(() => {
    const builders = [
      Skia.PathBuilder.Make(),
      Skia.PathBuilder.Make(),
      Skia.PathBuilder.Make(),
      Skia.PathBuilder.Make(),
      Skia.PathBuilder.Make(),
    ];

    let foundToday: { x: number; y: number } | null = null;

    for (const cell of heatmap.cells) {
      if (cell.isPadding) {
        continue;
      }
      const x = PAD + cell.col * STEP;
      const y = PAD + cell.row * STEP;
      builders[cell.level]?.addRRect({
        rect: { x, y, width: CELL, height: CELL },
        rx: RADIUS,
        ry: RADIUS,
      });
      if (cell.isToday) {
        foundToday = { x, y };
      }
    }

    const paths: [SkPath, SkPath, SkPath, SkPath, SkPath] = [
      builders[0]!.detach(),
      builders[1]!.detach(),
      builders[2]!.detach(),
      builders[3]!.detach(),
      builders[4]!.detach(),
    ];

    return { levelPaths: paths, todayRect: foundToday };
  }, [heatmap.cells]);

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

          <Canvas style={{ width: canvasWidth, height: canvasHeight }}>
            <Path path={levelPaths[0]} color={palette.levels[0]} />
            <Path path={levelPaths[1]} color={palette.levels[1]} />
            <Path path={levelPaths[2]} color={palette.levels[2]} />
            <Path path={levelPaths[3]} color={palette.levels[3]} />
            {/* Level 4 subtle glow halo + crisp foreground */}
            <Path path={levelPaths[4]} color={palette.glow}>
              <BlurMask blur={3.5} style="normal" />
            </Path>
            <Path path={levelPaths[4]} color={palette.levels[4]} />

            {todayRect ? (
              <RoundedRect
                x={todayRect.x - 1}
                y={todayRect.y - 1}
                width={CELL + 2}
                height={CELL + 2}
                r={RADIUS + 1}
                color={colors.heatmapTodayRing}
                style="stroke"
                strokeWidth={1.5}
              />
            ) : null}
          </Canvas>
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
