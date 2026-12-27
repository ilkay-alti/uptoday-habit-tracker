import { memo, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import type { Habit, HabitLog } from '@/data/types';
import { getMatrixCells } from '@/domain/dateUtils';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, type CellShape } from '@/theme/tokens';

export type TileVisualKind = 'EMPTY' | 'LIT' | 'FROZEN' | 'GRACE' | 'MISSED_REASON';

export interface TileVisualState {
  kind: TileVisualKind;
  opacity: number;
  shade: 0 | 1 | 2 | 3 | 4;
}

/** 5-shade calm partial credit scale (empty tiles tinted at 12% of habit color). */
export function computeTileVisualState(
  habit: Habit,
  log: HabitLog | null | undefined
): TileVisualState {
  if (!log) {
    return { kind: 'EMPTY', opacity: 0.12, shade: 0 };
  }
  if (log.status === 'FROZEN') {
    return { kind: 'FROZEN', opacity: 0.12, shade: 0 };
  }
  if (log.status === 'GRACE') {
    return { kind: 'GRACE', opacity: 0.65, shade: 3 };
  }
  if (log.status === 'MISSED') {
    if (log.missReason || (log.note && log.note.trim().length > 0)) {
      return { kind: 'MISSED_REASON', opacity: 0.12, shade: 0 };
    }
    return { kind: 'EMPTY', opacity: 0.12, shade: 0 };
  }

  if (habit.type === 'QUIT') {
    if (log.status === 'DONE') {
      if (habit.quitSubmode === 'MAX_LIMIT' && habit.targetValue > 0 && log.value > 0) {
        const usageRatio = log.value / habit.targetValue;
        if (usageRatio <= 0.25) return { kind: 'LIT', opacity: 1, shade: 4 };
        if (usageRatio <= 0.6) return { kind: 'LIT', opacity: 0.76, shade: 3 };
        return { kind: 'LIT', opacity: 0.52, shade: 2 };
      }
      return { kind: 'LIT', opacity: 1, shade: 4 };
    }
  }

  const target = Math.max(0.0001, habit.targetValue);
  const ratio = log.value / target;

  if (log.status === 'DONE' || ratio >= 1) {
    return { kind: 'LIT', opacity: 1, shade: 4 };
  }
  if (ratio >= 0.6) {
    return { kind: 'LIT', opacity: 0.76, shade: 3 };
  }
  if (ratio >= 0.25) {
    return { kind: 'LIT', opacity: 0.52, shade: 2 };
  }
  if (log.value > 0) {
    return { kind: 'LIT', opacity: 0.3, shade: 1 };
  }
  return { kind: 'EMPTY', opacity: 0.12, shade: 0 };
}

interface TileHeatmapProps {
  habit: Habit;
  logs: readonly HabitLog[];
  todayKey: string;
  variant?: 'card' | 'year';
  weekCount?: number;
  showMonthLabels?: boolean;
  scrollable?: boolean;
  cellShapeOverride?: CellShape;
  onPressCell?: (dateKey: string, isFuture: boolean) => void;
}

export const TileHeatmap = memo(function TileHeatmap({
  habit,
  logs,
  todayKey,
  variant,
  weekCount,
  showMonthLabels,
  scrollable = true,
  cellShapeOverride,
  onPressCell,
}: TileHeatmapProps) {
  const { dict } = useI18n();
  const themeId = useSettingsStore((s) => s.theme);
  const storeShape = useSettingsStore((s) => s.cellShape);
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const palette = getThemePalette(themeId);
  const shape = cellShapeOverride ?? storeShape;
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [measuredWidth, setMeasuredWidth] = useState(0);

  const isYear = variant === 'year' || (weekCount ?? 0) > 30;
  const displayMonths = showMonthLabels ?? isYear;

  const cellSize = isYear ? 8 : 9.5;
  const gap = isYear ? 2 : 2.5;
  const radius = isYear ? 2 : 2.5;
  const step = cellSize + gap;

  const autoWeeks =
    scrollable && !isYear && weekCount === undefined && measuredWidth > 0
      ? Math.max(24, Math.floor((measuredWidth + gap) / step))
      : undefined;
  const resolvedWeeks = weekCount ?? autoWeeks ?? (isYear ? 52 : 26);

  const onContainerLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - measuredWidth) > 2) {
      setMeasuredWidth(w);
    }
  };

  const grid = useMemo(
    () => getMatrixCells(todayKey, resolvedWeeks, weekStartsOn),
    [todayKey, resolvedWeeks, weekStartsOn]
  );

  const logByDate = useMemo(() => {
    const map = new Map<string, HabitLog>();
    for (const l of logs) {
      map.set(l.date, l);
    }
    return map;
  }, [logs]);

  const svgWidth = grid.columns * step - gap;
  const svgHeight = 7 * step - gap;

  const handleTap = (e: GestureResponderEvent) => {
    if (!onPressCell) return;
    const { locationX, locationY } = e.nativeEvent;
    const col = Math.floor(locationX / step);
    const row = Math.floor(locationY / step);
    if (col < 0 || col >= grid.columns || row < 0 || row >= 7) return;
    const found = grid.cells.find((c) => c.col === col && c.row === row);
    if (found) {
      onPressCell(found.date, found.isFuture);
    }
  };

  const renderShape = (
    key: string,
    x: number,
    y: number,
    fill: string,
    stroke?: string,
    strokeWidth = 0
  ) => {
    if (shape === 'dot') {
      return (
        <Circle
          key={key}
          cx={x + cellSize / 2}
          cy={y + cellSize / 2}
          r={cellSize * 0.44}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    }
    if (shape === 'capsule') {
      const capW = cellSize * 0.56;
      const capX = x + (cellSize - capW) / 2;
      return (
        <Rect
          key={key}
          x={capX}
          y={y}
          width={capW}
          height={cellSize}
          rx={capW / 2}
          ry={capW / 2}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    }
    return (
      <Rect
        key={key}
        x={x}
        y={y}
        width={cellSize}
        height={cellSize}
        rx={radius}
        ry={radius}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  };

  const content = (
    <View style={{ width: svgWidth }}>
      {displayMonths ? (
        <View style={styles.monthRow}>
          {grid.monthLabels.map((m) => (
            <Text
              key={`${m.monthIndex}-${m.col}`}
              style={[
                styles.monthText,
                {
                  color: palette.textSecondary,
                  left: m.col * step,
                },
              ]}
            >
              {dict.monthsShort[m.monthIndex]}
            </Text>
          ))}
        </View>
      ) : null}

      <Pressable onPress={onPressCell ? handleTap : undefined} disabled={!onPressCell}>
        <Svg width={svgWidth} height={svgHeight}>
          {grid.cells.map((cell) => {
            const x = cell.col * step;
            const y = cell.row * step;
            const log = cell.isFuture ? null : logByDate.get(cell.date);
            const state = computeTileVisualState(habit, log);

            if (state.kind === 'FROZEN') {
              return renderShape(
                cell.date,
                x + 0.5,
                y + 0.5,
                hexToRgba(habit.color, 0.12),
                palette.amber,
                1
              );
            }

            if (state.kind === 'GRACE') {
              return renderShape(
                cell.date,
                x,
                y,
                hexToRgba(palette.amber, state.opacity),
                cell.isToday ? palette.textPrimary : undefined,
                cell.isToday ? 1 : 0
              );
            }

            if (state.kind === 'MISSED_REASON') {
              return renderShape(
                cell.date,
                x,
                y,
                hexToRgba(habit.color, 0.12),
                cell.isToday ? palette.textPrimary : undefined,
                cell.isToday ? 1 : 0
              );
            }

            return renderShape(
              cell.date,
              x,
              y,
              hexToRgba(habit.color, cell.isFuture ? 0.06 : state.opacity),
              cell.isToday ? palette.textPrimary : undefined,
              cell.isToday ? 1 : 0
            );
          })}

          {grid.cells.map((cell) => {
            if (cell.isFuture) return null;
            const log = logByDate.get(cell.date);
            const state = computeTileVisualState(habit, log);
            if (state.kind !== 'MISSED_REASON') return null;
            return (
              <Circle
                key={`mr-dot-${cell.date}`}
                cx={cell.col * step + cellSize / 2}
                cy={cell.row * step + cellSize / 2}
                r={Math.max(1.4, cellSize * 0.17)}
                fill={palette.coral}
              />
            );
          })}
        </Svg>
      </Pressable>
    </View>
  );

  if (!scrollable) {
    return <View style={styles.root}>{content}</View>;
  }

  return (
    <View style={styles.root} onLayout={onContainerLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onContentSizeChange={() => {
          scrollRef.current?.scrollToEnd({ animated: false });
        }}
      >
        {content}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  monthRow: {
    position: 'relative',
    height: 15,
    marginBottom: 4,
  },
  monthText: {
    position: 'absolute',
    fontFamily: fontFamilies.sansMedium,
    fontSize: 10,
    lineHeight: 13,
  },
});
