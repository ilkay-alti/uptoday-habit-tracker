import { memo, useMemo, useState } from 'react';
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
import { computeLedCellState } from '@/domain/streakEngine';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, type CellShape } from '@/theme/tokens';

interface LEDMatrixGridProps {
  habit: Habit;
  logs: readonly HabitLog[];
  todayKey: string;
  weekCount?: number;
  showMonthLabels?: boolean;
  scrollable?: boolean;
  cellShapeOverride?: CellShape;
  onPressCell?: (dateKey: string, isFuture: boolean) => void;
}

export const LEDMatrixGrid = memo(function LEDMatrixGrid({
  habit,
  logs,
  todayKey,
  weekCount = 14,
  showMonthLabels = false,
  scrollable = false,
  cellShapeOverride,
  onPressCell,
}: LEDMatrixGridProps) {
  const { dict } = useI18n();
  const themeId = useSettingsStore((s) => s.theme);
  const storeShape = useSettingsStore((s) => s.cellShape);
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const palette = getThemePalette(themeId);
  const shape = cellShapeOverride ?? storeShape;

  const [measuredWidth, setMeasuredWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - measuredWidth) > 1) {
      setMeasuredWidth(w);
    }
  };

  const grid = useMemo(
    () => getMatrixCells(todayKey, weekCount, weekStartsOn),
    [todayKey, weekCount, weekStartsOn]
  );

  const logByDate = useMemo(() => {
    const map = new Map<string, HabitLog>();
    for (const l of logs) {
      map.set(l.date, l);
    }
    return map;
  }, [logs]);

  const innerPad = 8;
  const gap = weekCount > 24 ? 2.5 : 4;
  const fixedCell = weekCount > 24 ? 7.5 : 0;

  const available = Math.max(120, measuredWidth - innerPad * 2);
  const cellSize =
    scrollable && fixedCell > 0
      ? fixedCell
      : Math.max(4, (available - gap * (grid.columns - 1)) / grid.columns);
  const step = cellSize + gap;
  const svgWidth = grid.columns * step - gap;
  const svgHeight = 7 * step - gap;
  const isReady = scrollable || measuredWidth > 0;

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
    const rx = Math.min(radii.cell, cellSize * 0.25);
    return (
      <Rect
        key={key}
        x={x}
        y={y}
        width={cellSize}
        height={cellSize}
        rx={rx}
        ry={rx}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  };

  const content = (
    <View style={{ width: svgWidth }}>
      <Pressable onPress={onPressCell ? handleTap : undefined} disabled={!onPressCell}>
        <Svg width={svgWidth} height={svgHeight}>
          {grid.cells.map((cell) => {
            const x = cell.col * step;
            const y = cell.row * step;
            const log = cell.isFuture ? null : logByDate.get(cell.date);
            const state = computeLedCellState(habit, log);

            if (state.kind === 'FROZEN') {
              return renderShape(
                cell.date,
                x + 0.6,
                y + 0.6,
                palette.emptyCell,
                palette.amber,
                1.25
              );
            }

            if (state.kind === 'GRACE') {
              return renderShape(
                cell.date,
                x,
                y,
                hexToRgba(palette.amber, state.opacity)
              );
            }

            if (state.kind === 'MISSED_REASON') {
              return null;
            }

            if (state.kind === 'LIT') {
              return renderShape(
                cell.date,
                x,
                y,
                hexToRgba(habit.color, state.opacity),
                cell.isToday ? palette.textPrimary : undefined,
                cell.isToday ? 1 : 0
              );
            }

            return renderShape(
              cell.date,
              x,
              y,
              palette.emptyCell,
              cell.isToday ? palette.border : undefined,
              cell.isToday ? 1 : 0
            );
          })}

          {grid.cells.map((cell) => {
            if (cell.isFuture) return null;
            const log = logByDate.get(cell.date);
            const state = computeLedCellState(habit, log);
            if (state.kind !== 'MISSED_REASON') return null;
            const x = cell.col * step;
            const y = cell.row * step;
            const rx = Math.min(radii.cell, cellSize * 0.25);
            return (
              <Rect
                key={`mr-bg-${cell.date}`}
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                rx={shape === 'dot' ? cellSize / 2 : rx}
                ry={shape === 'dot' ? cellSize / 2 : rx}
                fill={palette.emptyCell}
              />
            );
          })}

          {grid.cells.map((cell) => {
            if (cell.isFuture) return null;
            const log = logByDate.get(cell.date);
            const state = computeLedCellState(habit, log);
            if (state.kind !== 'MISSED_REASON') return null;
            const x = cell.col * step;
            const y = cell.row * step;
            return (
              <Circle
                key={`mr-dot-${cell.date}`}
                cx={x + cellSize / 2}
                cy={y + cellSize / 2}
                r={Math.max(1.5, cellSize * 0.17)}
                fill={palette.coral}
              />
            );
          })}
        </Svg>
      </Pressable>

      {showMonthLabels ? (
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
              {dict.monthsNarrow[m.monthIndex]}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.well,
        {
          backgroundColor: palette.recessed,
          borderColor: palette.borderSubtle,
          padding: innerPad,
        },
      ]}
    >
      {!isReady ? (
        <View style={{ height: weekCount > 24 ? 76 : 110 }} />
      ) : scrollable ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 4 }}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  well: {
    borderRadius: radii.well,
    borderWidth: 1,
    width: '100%',
  },
  monthRow: {
    position: 'relative',
    height: 15,
    marginTop: 5,
  },
  monthText: {
    position: 'absolute',
    fontFamily: fontFamilies.monoMedium,
    fontSize: 9.5,
  },
});
