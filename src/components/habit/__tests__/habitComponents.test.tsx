import { act, fireEvent, render, screen } from '@testing-library/react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { makeHabit, makeLog, resetStores } from '@/test/factories';
import { useHabitStore } from '@/stores/useHabitStore';
import { CompactHabitRow } from '../CompactHabitRow';
import { HabitCard } from '../HabitCard';
import { InlineFocusTimer } from '../InlineFocusTimer';
import { MonthHabitTile } from '../MonthHabitTile';
import { QuickPresetRow } from '../QuickPresetRow';
import { QuitQuickLogRow } from '../QuitQuickLogRow';

describe('habit components', () => {
  const today = '2026-03-18';

  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
    Platform.OS = 'ios';
  });

  it('QuickPresetRow renders up to 3 borderless presets and increments habit store on press', () => {
    const incrementBy = vi.fn().mockResolvedValue(undefined);
    useHabitStore.setState({ incrementBy } as never);

    const habit = makeHabit({
      id: 'h-water',
      trackingMode: 'MEASURE',
      presets: [0.25, 0.5, 1, 2],
      unit: 'L',
      decimalPrecision: 0.25,
    });

    render(<QuickPresetRow habit={habit} />);
    expect(screen.getByText('+0.25L')).toBeTruthy();
    expect(screen.getByText('+0.50L')).toBeTruthy();
    expect(screen.getByText('+1.00L')).toBeTruthy();
    expect(screen.queryByText('+2.00L')).toBeNull();

    fireEvent.click(screen.getByText('+0.50L'));
    expect(incrementBy).toHaveBeenCalledWith('h-water', 0.5);
  });

  it('QuitQuickLogRow uses presets or mode-appropriate defaults and increments usage', () => {
    const incrementBy = vi.fn().mockResolvedValue(undefined);
    useHabitStore.setState({ incrementBy } as never);

    const durationQuit = makeHabit({
      id: 'q-soc',
      type: 'QUIT',
      quitSubmode: 'MAX_LIMIT',
      trackingMode: 'DURATION',
      presets: [],
      unit: 'min',
    });

    const { rerender } = render(<QuitQuickLogRow habit={durationQuit} />);
    fireEvent.click(screen.getByText('+5m'));
    expect(incrementBy).toHaveBeenCalledWith('q-soc', 5);
    expect(screen.getByText('+15m')).toBeTruthy();

    rerender(
      <QuitQuickLogRow
        habit={makeHabit({
          id: 'q-cnt',
          type: 'QUIT',
          quitSubmode: 'MAX_LIMIT',
          trackingMode: 'COUNT',
          presets: [],
          quickStep: 2,
          unit: 'cups',
        })}
      />
    );
    expect(screen.getByText('+2cups')).toBeTruthy();
  });

  it('InlineFocusTimer ticks live, toggles keep-awake on native, pauses, resumes, and completes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-18T10:00:00.000Z'));

    const completeTimer = vi.fn().mockResolvedValue(undefined);
    const logValue = vi.fn().mockResolvedValue(undefined);
    const habit = makeHabit({
      id: 't1',
      trackingMode: 'DURATION',
      targetValue: 30,
      timerStyle: 'COUNTDOWN',
      keepScreenAwake: true,
    });
    useHabitStore.setState({
      habits: [habit],
      activeTimers: {
        t1: {
          habitId: 't1',
          startedAtMs: Date.now(),
          elapsedSeconds: 0,
          loggedSeconds: 0,
          running: true,
        },
      },
      completeTimer,
      logValue,
    } as never);

    render(<InlineFocusTimer habit={habit} />);
    expect(screen.getByText('30:00')).toBeTruthy();
    expect(activateKeepAwakeAsync).toHaveBeenCalledWith('pulsegrid-timer-t1');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('29:55')).toBeTruthy();

    fireEvent.click(screen.getByText('PAUSE'));
    expect(useHabitStore.getState().activeTimers.t1?.running).toBe(false);
    expect(deactivateKeepAwake).toHaveBeenCalledWith('pulsegrid-timer-t1');
    expect(screen.getByText('RESUME')).toBeTruthy();

    fireEvent.click(screen.getByText('DONE'));
    expect(completeTimer).toHaveBeenCalledWith('t1');

    vi.useRealTimers();
  });

  it('HabitCard renders BINARY, MEASURE (long-press modal), DURATION, and calm QUIT MAX_LIMIT without terminal brackets', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-18T10:00:00.000Z'));
    const toggleBinary = vi.fn().mockResolvedValue(undefined);
    const logValue = vi.fn().mockResolvedValue(undefined);
    const incrementBy = vi.fn().mockResolvedValue(undefined);
    useHabitStore.setState({ toggleBinary, logValue, incrementBy } as never);

    const binary = makeHabit({ id: 'b1', title: 'Meditate', trackingMode: 'BINARY' });
    const { rerender } = render(<HabitCard habit={binary} logs={[]} todayKey={today} />);

    fireEvent.click(screen.getByText('Meditate'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/habit/[id]', params: { id: 'b1' } });

    fireEvent.click(screen.getByRole('button', { name: 'Meditate' }));
    expect(toggleBinary).toHaveBeenCalledWith('b1', today);

    const measure = makeHabit({
      id: 'm1',
      title: 'Water',
      trackingMode: 'MEASURE',
      targetValue: 2.5,
      unit: 'L',
      presets: [0.25, 0.5, 1],
      decimalPrecision: 0.25,
    });
    rerender(
      <HabitCard
        habit={measure}
        logs={[makeLog({ habitId: 'm1', date: today, value: 1, status: 'PARTIAL' })]}
        todayKey={today}
      />
    );
    expect(screen.getByText('+0.25L')).toBeTruthy();

    fireEvent.contextMenu(screen.getByRole('button', { name: 'Water' }));
    const input = screen.getByPlaceholderText('0');
    fireEvent.change(input, { target: { value: '2,25' } });
    await act(async () => {
      fireEvent.click(screen.getByText('Save'));
    });
    expect(logValue).toHaveBeenCalledWith('m1', today, 2.25);

    const duration = makeHabit({
      id: 'd1',
      title: 'Deep Code',
      trackingMode: 'DURATION',
      targetValue: 20,
      unit: 'min',
      timerStyle: 'POMODORO',
    });
    useHabitStore.setState({
      habits: [duration],
      logs: [makeLog({ habitId: 'd1', date: today, value: 5, status: 'PARTIAL' })],
      activeTimers: {},
    } as never);
    rerender(
      <HabitCard
        habit={duration}
        logs={[makeLog({ habitId: 'd1', date: today, value: 5, status: 'PARTIAL' })]}
        todayKey={today}
      />
    );
    expect(screen.getByText(/5\/20m \(25%\)/)).toBeTruthy();
    expect(screen.queryByText('PAUSE')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Deep Code' }));
    expect(screen.getByText('PAUSE')).toBeTruthy();
    expect(screen.getByText('20:00')).toBeTruthy();

    const quit = makeHabit({
      id: 'q1',
      title: 'Social Feed',
      type: 'QUIT',
      quitSubmode: 'MAX_LIMIT',
      trackingMode: 'DURATION',
      targetValue: 30,
      graceLimit: 10,
      unit: 'min',
      presets: [5, 15],
    });
    rerender(
      <HabitCard
        habit={quit}
        logs={[makeLog({ habitId: 'q1', date: today, value: 35, status: 'GRACE' })]}
        todayKey={today}
      />
    );
    // No chunky MAX badge bracket
    expect(screen.queryByText('MAX 30M')).toBeNull();
    expect(screen.getByText('0m')).toBeTruthy();
    expect(screen.getByText('+15m')).toBeTruthy();
    vi.useRealTimers();
  });

  it('CompactHabitRow renders streak, 5 mini day tiles, and quick-checks binary habits', () => {
    const toggleBinary = vi.fn().mockResolvedValue(undefined);
    useHabitStore.setState({ toggleBinary } as never);
    const habit = makeHabit({ id: 'c1', title: 'Read', trackingMode: 'BINARY' });
    render(
      <CompactHabitRow
        habit={habit}
        logs={[makeLog({ habitId: 'c1', date: today, status: 'DONE' })]}
        todayKey={today}
      />
    );
    expect(screen.getByText('Read')).toBeTruthy();
    expect(screen.getByText('1 day streak')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Read' }));
    expect(toggleBinary).toHaveBeenCalledWith('c1', today);
  });

  it('MonthHabitTile renders title and quick-check button for 2-column comparison view', () => {
    const toggleBinary = vi.fn().mockResolvedValue(undefined);
    useHabitStore.setState({ toggleBinary } as never);
    const habit = makeHabit({ id: 'mt1', title: 'Stretch', trackingMode: 'BINARY' });
    render(<MonthHabitTile habit={habit} logs={[]} todayKey={today} />);
    expect(screen.getByText('Stretch')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Complete Stretch' }));
    expect(toggleBinary).toHaveBeenCalledWith('mt1', today);
  });
});
