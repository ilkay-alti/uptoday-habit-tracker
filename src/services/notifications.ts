import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Habit } from '@/data/types';

export async function configureNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch {
    // Safe fallback
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

export async function getNotificationPermissionStatus(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const res = await Notifications.getPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

function habitNotifPrefix(habitId: string): string {
  return `pulsegrid:${habitId}:`;
}

export async function cancelHabitReminders(habitId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const prefix = habitNotifPrefix(habitId);
    for (const item of scheduled) {
      if (item.identifier.startsWith(prefix)) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // Safe fallback in Expo Go / simulator
  }
}

export async function syncHabitReminders(
  habit: Habit,
  timesHhmm: readonly string[],
  isDoneToday: boolean
): Promise<void> {
  if (Platform.OS === 'web') return;
  await cancelHabitReminders(habit.id);
  if (habit.archived || timesHhmm.length === 0) return;

  // "Stay silent if already done" skips scheduling for remaining slot today when completed
  if (habit.quietReminderWhenDone && isDoneToday) {
    return;
  }

  const allowed = await requestNotificationPermission();
  if (!allowed) return;

  const limited = timesHhmm.slice(0, 3);
  for (let i = 0; i < limited.length; i += 1) {
    const time = limited[i];
    if (!time) continue;
    const [hStr, mStr] = time.split(':');
    const hour = Math.max(0, Math.min(23, Number(hStr ?? 9)));
    const minute = Math.max(0, Math.min(59, Number(mStr ?? 0)));

    try {
      await Notifications.scheduleNotificationAsync({
        identifier: `${habitNotifPrefix(habit.id)}${i}`,
        content: {
          title: habit.title,
          body: habit.description ?? 'Time to log your daily signal.',
          data: { habitId: habit.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        },
      });
    } catch {
      // Safe fallback
    }
  }
}
