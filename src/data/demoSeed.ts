import { addDaysKey, getIsoWeekday, toDateKey } from '@/domain/dateUtils';
import type { MissReasonTag } from './types';
import { HabitRepo } from './repositories/HabitRepo';
import { LogRepo } from './repositories/LogRepo';
import { ProgressRepo } from './repositories/ProgressRepo';

const DEMO_PREFIX = 'demo-';

export async function loadDemoData(): Promise<void> {
  const existing = await HabitRepo.list({ includeArchived: true });
  if (existing.some((h) => h.id.startsWith(DEMO_PREFIX))) {
    return;
  }

  const today = toDateKey();

  const coding = await HabitRepo.upsert({
    id: `${DEMO_PREFIX}coding`,
    title: 'Deep Coding',
    description: 'System design & side-project work',
    iconKind: 'ICON',
    iconValue: 'terminal',
    color: '#10B981',
    type: 'BUILD',
    trackingMode: 'DURATION',
    targetValue: 45,
    unit: 'min',
    minViableGoal: 15,
    timerStyle: 'POMODORO',
    autoLogTimer: true,
    keepScreenAwake: true,
    scheduleType: 'DAILY',
    streakGoal: 21,
    autoFreeze: true,
    categoryIds: ['cat-focus'],
    reminderTimes: ['21:00'],
  });

  const hydration = await HabitRepo.upsert({
    id: `${DEMO_PREFIX}hydration`,
    title: 'Hydration',
    description: 'Filtered water intake across work blocks',
    iconKind: 'ICON',
    iconValue: 'droplet',
    color: '#38BDF8',
    type: 'BUILD',
    trackingMode: 'MEASURE',
    targetValue: 2.5,
    unit: 'L',
    decimalPrecision: 0.25,
    quickStep: 0.25,
    presets: [0.25, 0.5, 1],
    minViableGoal: 1.5,
    scheduleType: 'DAILY',
    categoryIds: ['cat-health'],
    reminderTimes: ['11:00'],
  });

  const pushups = await HabitRepo.upsert({
    id: `${DEMO_PREFIX}pushups`,
    title: 'Pushups',
    description: 'Daily bodyweight sets',
    iconKind: 'ICON',
    iconValue: 'dumbbell',
    color: '#14B8A6',
    type: 'BUILD',
    trackingMode: 'COUNT',
    targetValue: 3,
    unit: 'sets',
    quickStep: 1,
    minViableGoal: 1,
    scheduleType: 'DAILY',
    categoryIds: ['cat-fitness'],
  });

  const social = await HabitRepo.upsert({
    id: `${DEMO_PREFIX}social`,
    title: 'Social Media',
    description: 'Cap scrolling to protect focus',
    iconKind: 'ICON',
    iconValue: 'hourglass',
    color: '#F43F5E',
    type: 'QUIT',
    quitSubmode: 'MAX_LIMIT',
    trackingMode: 'DURATION',
    targetValue: 30,
    unit: 'min',
    quickStep: 5,
    presets: [5, 15],
    graceLimit: 10,
    triggerNote: 'Avoid feeds after 22:00',
    scheduleType: 'DAILY',
    categoryIds: ['cat-quit'],
  });

  const sleep = await HabitRepo.upsert({
    id: `${DEMO_PREFIX}sleep`,
    title: 'Sleep 7h+',
    description: 'Restorative baseline sleep',
    iconKind: 'ICON',
    iconValue: 'moon',
    color: '#A78BFA',
    type: 'BUILD',
    trackingMode: 'BINARY',
    targetValue: 1,
    scheduleType: 'DAILY',
    categoryIds: ['cat-health'],
  });

  const reasons: MissReasonTag[] = [
    'TIRED',
    'TIRED',
    'SCHEDULE_SHIFT',
    'NO_TIME',
    'FORGOT',
  ];

  for (let i = 1; i <= 60; i += 1) {
    const dk = addDaysKey(today, -i);
    const wd = getIsoWeekday(dk);
    const seed = (i * 13 + wd * 7) % 100;

    // Sleep correlated with coding
    const sleptWell = seed < 74;
    await LogRepo.upsert({
      habitId: sleep.id,
      date: dk,
      value: sleptWell ? 1 : 0,
      status: sleptWell ? 'DONE' : 'MISSED',
      missReason: sleptWell ? null : 'SCHEDULE_SHIFT',
    });

    // Deep coding: misses cluster on Wednesdays with 'TIRED'
    if (i === 5) {
      await LogRepo.upsert({
        habitId: coding.id,
        date: dk,
        value: 0,
        status: 'FROZEN',
        note: 'Protected during travel day',
      });
    } else if (wd === 3 && i % 2 === 1) {
      await LogRepo.upsert({
        habitId: coding.id,
        date: dk,
        value: 0,
        status: 'MISSED',
        missReason: 'TIRED',
        note: i === 3 ? 'Late evening crash.' : null,
      });
    } else if (seed % 7 === 0) {
      await LogRepo.upsert({
        habitId: coding.id,
        date: dk,
        value: 20,
        status: 'PARTIAL',
        note: 'Short session after shift.',
      });
    } else if (sleptWell || seed < 55) {
      await LogRepo.upsert({
        habitId: coding.id,
        date: dk,
        value: 45,
        status: 'DONE',
      });
    } else {
      await LogRepo.upsert({
        habitId: coding.id,
        date: dk,
        value: 0,
        status: 'MISSED',
        missReason: reasons[i % reasons.length],
      });
    }

    // Hydration varied
    const waterVal = seed < 60 ? 2.5 : seed < 84 ? 1.75 : 0.75;
    await LogRepo.upsert({
      habitId: hydration.id,
      date: dk,
      value: waterVal,
      status: waterVal >= 2.5 ? 'DONE' : 'PARTIAL',
    });

    // Pushups
    const sets = seed < 78 ? 3 : seed < 92 ? 2 : 0;
    await LogRepo.upsert({
      habitId: pushups.id,
      date: dk,
      value: sets,
      status: sets >= 3 ? 'DONE' : sets > 0 ? 'PARTIAL' : 'MISSED',
      missReason: sets === 0 ? 'LOW_ENERGY' : null,
    });

    // Social Media max limit
    const mins = seed < 72 ? 15 : seed < 88 ? 35 : 48;
    await LogRepo.upsert({
      habitId: social.id,
      date: dk,
      value: mins,
      status: mins <= 30 ? 'DONE' : mins <= 40 ? 'GRACE' : 'MISSED',
      missReason: mins > 40 ? 'TIRED' : null,
    });
  }

  // Today's live snapshot matching screen 01 vibe
  await LogRepo.upsert({
    habitId: hydration.id,
    date: today,
    value: 1.75,
    status: 'PARTIAL',
  });
  await LogRepo.upsert({
    habitId: pushups.id,
    date: today,
    value: 3,
    status: 'DONE',
  });
  await LogRepo.upsert({
    habitId: social.id,
    date: today,
    value: 12,
    status: 'DONE',
  });
  await LogRepo.upsert({
    habitId: coding.id,
    date: today,
    value: 45,
    status: 'DONE',
    note: 'Finished SQLite migration.',
  });

  await ProgressRepo.update({
    xp: 420,
    level: 4,
    coins: 140,
    freezeTokens: 2,
  });
  await ProgressRepo.unlockBadge('FIRST_CHAIN');
  await ProgressRepo.unlockBadge('7_DAY_CHAIN');
  await ProgressRepo.unlockBadge('BAD_DAY_SAVER');
}
