import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { makeHabit } from '@/test/factories';
import {
  cancelHabitReminders,
  configureNotifications,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  syncHabitReminders,
} from '../notifications';

const notifMocks = vi.hoisted(() => ({
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn(),
  requestPermissionsAsync: vi.fn(),
  getAllScheduledNotificationsAsync: vi.fn(),
  cancelScheduledNotificationAsync: vi.fn(),
  scheduleNotificationAsync: vi.fn(),
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));

vi.mock('expo-notifications', () => notifMocks);

describe('notifications service', () => {
  beforeEach(() => {
    Platform.OS = 'ios';
    notifMocks.getPermissionsAsync.mockReset().mockResolvedValue({ granted: true });
    notifMocks.requestPermissionsAsync.mockReset().mockResolvedValue({ granted: true });
    notifMocks.getAllScheduledNotificationsAsync.mockReset().mockResolvedValue([]);
    notifMocks.cancelScheduledNotificationAsync.mockReset().mockResolvedValue(undefined);
    notifMocks.scheduleNotificationAsync.mockReset().mockResolvedValue('notif-id');
    notifMocks.setNotificationHandler.mockReset();
  });

  it('configures handler on native and skips on web', async () => {
    await configureNotifications();
    expect(notifMocks.setNotificationHandler).toHaveBeenCalledTimes(1);
    const handlerArg = notifMocks.setNotificationHandler.mock.calls[0]?.[0];
    await expect(handlerArg.handleNotification()).resolves.toMatchObject({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    });

    notifMocks.setNotificationHandler.mockClear();
    Platform.OS = 'web';
    await configureNotifications();
    expect(notifMocks.setNotificationHandler).not.toHaveBeenCalled();
  });

  it('handles permission check/request flows including web and errors', async () => {
    // Already granted → does not prompt
    expect(await requestNotificationPermission()).toBe(true);
    expect(notifMocks.requestPermissionsAsync).not.toHaveBeenCalled();

    // Not yet granted → requests permission
    notifMocks.getPermissionsAsync.mockResolvedValueOnce({ granted: false });
    notifMocks.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
    expect(await requestNotificationPermission()).toBe(true);
    expect(notifMocks.requestPermissionsAsync).toHaveBeenCalledTimes(1);

    // Rejected error → false
    notifMocks.getPermissionsAsync.mockRejectedValueOnce(new Error('fail'));
    expect(await getNotificationPermissionStatus()).toBe(false);

    // Web → false without calling native APIs
    Platform.OS = 'web';
    notifMocks.getPermissionsAsync.mockClear();
    expect(await requestNotificationPermission()).toBe(false);
    expect(await getNotificationPermissionStatus()).toBe(false);
    expect(notifMocks.getPermissionsAsync).not.toHaveBeenCalled();
  });

  it('cancels only notifications matching the target habit prefix', async () => {
    notifMocks.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
      { identifier: 'pulsegrid:h1:0' },
      { identifier: 'pulsegrid:h1:1' },
      { identifier: 'pulsegrid:h2:0' },
      { identifier: 'other:h1:0' },
    ]);

    await cancelHabitReminders('h1');

    expect(notifMocks.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
    expect(notifMocks.cancelScheduledNotificationAsync).toHaveBeenNthCalledWith(1, 'pulsegrid:h1:0');
    expect(notifMocks.cancelScheduledNotificationAsync).toHaveBeenNthCalledWith(2, 'pulsegrid:h1:1');
  });

  it('caps reminders at 3, clamps invalid times, and skips when archived or quiet-when-done', async () => {
    const habit = makeHabit({ id: 'h-focus', title: 'Read', quietReminderWhenDone: true });

    // Quiet-when-done cancels existing and does not reschedule
    await syncHabitReminders(habit, ['09:00'], true);
    expect(notifMocks.scheduleNotificationAsync).not.toHaveBeenCalled();

    // Archived habit cancels and skips scheduling
    await syncHabitReminders(makeHabit({ id: 'h-arch', archived: true }), ['09:00'], false);
    expect(notifMocks.scheduleNotificationAsync).not.toHaveBeenCalled();

    // Permission denied skips scheduling
    notifMocks.getPermissionsAsync.mockResolvedValueOnce({ granted: false });
    notifMocks.requestPermissionsAsync.mockResolvedValueOnce({ granted: false });
    await syncHabitReminders(habit, ['09:00'], false);
    expect(notifMocks.scheduleNotificationAsync).not.toHaveBeenCalled();

    // Normal sync caps at 3 and clamps out-of-range hour/minute
    await syncHabitReminders(habit, ['08:30', '29:90', '14:15', '22:00'], false);
    expect(notifMocks.scheduleNotificationAsync).toHaveBeenCalledTimes(3);
    expect(notifMocks.scheduleNotificationAsync).toHaveBeenNthCalledWith(1, {
      identifier: 'pulsegrid:h-focus:0',
      content: expect.objectContaining({ title: 'Read', data: { habitId: 'h-focus' } }),
      trigger: { type: 'daily', hour: 8, minute: 30 },
    });
    expect(notifMocks.scheduleNotificationAsync).toHaveBeenNthCalledWith(2, {
      identifier: 'pulsegrid:h-focus:1',
      content: expect.anything(),
      trigger: { type: 'daily', hour: 23, minute: 59 },
    });
    expect(notifMocks.scheduleNotificationAsync).toHaveBeenNthCalledWith(3, {
      identifier: 'pulsegrid:h-focus:2',
      content: expect.anything(),
      trigger: { type: 'daily', hour: 14, minute: 15 },
    });
  });

  it('skips scheduling when quietReminderWhenDone is false only if not done, otherwise schedules', async () => {
    const habit = makeHabit({ id: 'h-loud', quietReminderWhenDone: false });
    await syncHabitReminders(habit, ['18:00'], true);
    expect(notifMocks.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });
});
