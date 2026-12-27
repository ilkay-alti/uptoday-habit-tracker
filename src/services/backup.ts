import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { CategoryRepo } from '@/data/repositories/CategoryRepo';
import { HabitRepo } from '@/data/repositories/HabitRepo';
import { LogRepo } from '@/data/repositories/LogRepo';
import { ProgressRepo } from '@/data/repositories/ProgressRepo';
import type { BackupPayloadV1 } from '@/data/types';

export async function buildBackupJson(): Promise<string> {
  const [habits, logs, reminders, categories, progress, badges] = await Promise.all([
    HabitRepo.list({ includeArchived: true }),
    LogRepo.listAll(),
    HabitRepo.listReminders(),
    CategoryRepo.list(),
    ProgressRepo.get(),
    ProgressRepo.listBadges(),
  ]);

  const payload: BackupPayloadV1 = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    app: 'PulseGrid',
    habits,
    logs,
    reminders,
    categories,
    progress,
    badges,
  };
  return JSON.stringify(payload, null, 2);
}

export async function buildLogsCsv(): Promise<string> {
  const [habits, logs] = await Promise.all([
    HabitRepo.list({ includeArchived: true }),
    LogRepo.listAll(),
  ]);
  const titleById = new Map(habits.map((h) => [h.id, h.title]));
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const lines = ['date,habit_id,habit_title,value,status,miss_reason,note,updated_at'];
  for (const log of logs) {
    lines.push(
      [
        log.date,
        escape(log.habitId),
        escape(titleById.get(log.habitId) ?? ''),
        String(log.value),
        log.status,
        log.missReason ?? '',
        escape(log.note ?? ''),
        log.updatedAt,
      ].join(',')
    );
  }
  return lines.join('\n');
}

async function writeAndShareFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<boolean> {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return true;
  }

  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, { mimeType });
    return true;
  }
  return false;
}

export async function exportJsonBackup(): Promise<boolean> {
  const json = await buildBackupJson();
  const stamp = new Date().toISOString().slice(0, 10);
  return writeAndShareFile(`pulsegrid-backup-${stamp}.json`, json, 'application/json');
}

export async function exportCsvLogs(): Promise<boolean> {
  const csv = await buildLogsCsv();
  const stamp = new Date().toISOString().slice(0, 10);
  return writeAndShareFile(`pulsegrid-logs-${stamp}.csv`, csv, 'text/csv');
}

export async function importJsonBackup(): Promise<{ restored: boolean; habitsCount: number }> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
  });

  if (picked.canceled || !picked.assets[0]) {
    return { restored: false, habitsCount: 0 };
  }

  const asset = picked.assets[0];
  const file = new File(asset.uri);
  const raw = await file.text();
  const parsed = JSON.parse(raw) as Partial<BackupPayloadV1>;

  if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.habits) || !Array.isArray(parsed.logs)) {
    throw new Error('Invalid PulseGrid backup payload');
  }

  if (Array.isArray(parsed.categories)) {
    for (const c of parsed.categories) {
      if (!c.isSystem) {
        await CategoryRepo.create(c.name);
      }
    }
  }

  for (const h of parsed.habits) {
    await HabitRepo.upsert({
      id: h.id,
      title: h.title,
      description: h.description,
      iconKind: h.iconKind,
      iconValue: h.iconValue,
      color: h.color,
      type: h.type,
      quitSubmode: h.quitSubmode,
      trackingMode: h.trackingMode,
      targetValue: h.targetValue,
      unit: h.unit,
      decimalPrecision: h.decimalPrecision,
      quickStep: h.quickStep,
      presets: h.presets,
      minViableGoal: h.minViableGoal,
      graceLimit: h.graceLimit,
      timerStyle: h.timerStyle,
      autoLogTimer: h.autoLogTimer,
      keepScreenAwake: h.keepScreenAwake,
      moneySavedPerDay: h.moneySavedPerDay,
      triggerNote: h.triggerNote,
      scheduleType: h.scheduleType,
      scheduleConfig: h.scheduleConfig,
      streakGoal: h.streakGoal,
      autoFreeze: h.autoFreeze,
      quietReminderWhenDone: h.quietReminderWhenDone,
      categoryIds: h.categoryIds,
    });
    if (h.archived) {
      await HabitRepo.setArchived(h.id, true);
    }
  }

  for (const l of parsed.logs) {
    await LogRepo.upsert({
      habitId: l.habitId,
      date: l.date,
      value: l.value,
      status: l.status,
      missReason: l.missReason,
      note: l.note,
    });
  }

  if (parsed.progress) {
    await ProgressRepo.update({
      xp: parsed.progress.xp,
      level: parsed.progress.level,
      coins: parsed.progress.coins,
      freezeTokens: parsed.progress.freezeTokens,
      activeTheme: parsed.progress.activeTheme,
      activeCellShape: parsed.progress.activeCellShape,
      unlockedItems: parsed.progress.unlockedItems,
      partialCountsForStreak: parsed.progress.partialCountsForStreak,
      weekStartsOn: parsed.progress.weekStartsOn,
      hapticsEnabled: parsed.progress.hapticsEnabled,
      language: parsed.progress.language,
    });
  }

  return { restored: true, habitsCount: parsed.habits.length };
}
