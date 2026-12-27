import type { CellShape, ThemeId } from '@/theme/tokens';

export type Locale = 'en' | 'tr';

export type HabitType = 'BUILD' | 'QUIT';
export type QuitSubmode = 'ABSTAIN' | 'MAX_LIMIT';
export type TrackingMode = 'BINARY' | 'COUNT' | 'MEASURE' | 'DURATION';
export type TimerStyle = 'COUNTDOWN' | 'STOPWATCH' | 'POMODORO';
export type ScheduleType =
  | 'DAILY'
  | 'WEEKDAYS'
  | 'WEEKLY_QUOTA'
  | 'MONTHLY_QUOTA'
  | 'EVERY_X_DAYS';
export type LogStatus = 'DONE' | 'PARTIAL' | 'FROZEN' | 'GRACE' | 'MISSED';
export type IconKind = 'ICON' | 'EMOJI';

export type MissReasonTag =
  | 'TIRED'
  | 'SCHEDULE_SHIFT'
  | 'NO_TIME'
  | 'FORGOT'
  | 'SICK'
  | 'LOW_ENERGY';

export interface ScheduleConfig {
  /** ISO weekdays 1=Mon..7=Sun for WEEKDAYS */
  weekdays?: number[];
  /** Target completions per week for WEEKLY_QUOTA */
  weeklyQuota?: number;
  /** Target completions per month for MONTHLY_QUOTA */
  monthlyQuota?: number;
  /** Interval in days (>=2) for EVERY_X_DAYS */
  intervalDays?: number;
  /** Anchor YYYY-MM-DD for EVERY_X_DAYS */
  anchorDate?: string;
}

export interface Habit {
  id: string;
  title: string;
  description: string | null;
  iconKind: IconKind;
  iconValue: string;
  color: string;
  type: HabitType;
  quitSubmode: QuitSubmode | null;
  trackingMode: TrackingMode;
  targetValue: number;
  unit: string | null;
  decimalPrecision: number;
  quickStep: number;
  presets: number[];
  minViableGoal: number | null;
  graceLimit: number | null;
  timerStyle: TimerStyle;
  autoLogTimer: boolean;
  keepScreenAwake: boolean;
  moneySavedPerDay: number | null;
  triggerNote: string | null;
  scheduleType: ScheduleType;
  scheduleConfig: ScheduleConfig;
  streakGoal: number | null;
  autoFreeze: boolean;
  quietReminderWhenDone: boolean;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
  categoryIds?: string[];
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  value: number;
  status: LogStatus;
  missReason: MissReasonTag | null;
  note: string | null;
  updatedAt: string;
}

export interface HabitReminder {
  id: string;
  habitId: string;
  timeHhmm: string;
  enabled: boolean;
}

export interface Category {
  id: string;
  name: string;
  isSystem: boolean;
  sortOrder: number;
}

export interface UserProgress {
  id: 1;
  xp: number;
  level: number;
  coins: number;
  freezeTokens: number;
  activeTheme: ThemeId;
  activeCellShape: CellShape;
  unlockedItems: string[];
  isPro: boolean;
  partialCountsForStreak: boolean;
  weekStartsOn: 0 | 1;
  hapticsEnabled: boolean;
  language: Locale;
}

export interface UnlockedBadge {
  id: string;
  code: BadgeCode;
  unlockedAt: string;
}

export type BadgeCode =
  | 'FIRST_CHAIN'
  | '7_DAY_CHAIN'
  | 'BAD_DAY_SAVER'
  | '10H_DEEP_FOCUS'
  | '30_DAY_IRON'
  | 'PERFECT_WEEK'
  | 'FREEZE_GUARDIAN'
  | 'HUNDRED_LOGS';

export interface HabitDraft {
  id?: string;
  title: string;
  description?: string | null;
  iconKind: IconKind;
  iconValue: string;
  color: string;
  type: HabitType;
  quitSubmode?: QuitSubmode | null;
  trackingMode: TrackingMode;
  targetValue: number;
  unit?: string | null;
  decimalPrecision?: number;
  quickStep?: number;
  presets?: number[];
  minViableGoal?: number | null;
  graceLimit?: number | null;
  timerStyle?: TimerStyle;
  autoLogTimer?: boolean;
  keepScreenAwake?: boolean;
  moneySavedPerDay?: number | null;
  triggerNote?: string | null;
  scheduleType: ScheduleType;
  scheduleConfig?: ScheduleConfig;
  streakGoal?: number | null;
  autoFreeze?: boolean;
  quietReminderWhenDone?: boolean;
  categoryIds?: string[];
  reminderTimes?: string[];
}

export type TemplateCategory =
  | 'popular'
  | 'focus'
  | 'fitness'
  | 'health'
  | 'quit'
  | 'mindfulness'
  | 'finance'
  | 'learning';

export interface HabitTemplate {
  id: string;
  category: TemplateCategory;
  popular?: boolean;
  titleEn: string;
  titleTr: string;
  descriptionEn: string;
  descriptionTr: string;
  iconName: string;
  emoji: string;
  color: string;
  type: HabitType;
  quitSubmode?: QuitSubmode | null;
  trackingMode: TrackingMode;
  targetValue: number;
  unit?: string | null;
  decimalPrecision?: number;
  quickStep?: number;
  presets?: number[];
  minViableGoal?: number | null;
  graceLimit?: number | null;
  timerStyle?: TimerStyle;
  scheduleType: ScheduleType;
  scheduleConfig?: ScheduleConfig;
  defaultCategoryName: string;
}

export interface BackupPayloadV1 {
  schemaVersion: 1;
  exportedAt: string;
  app: 'PulseGrid';
  habits: Habit[];
  logs: HabitLog[];
  reminders: HabitReminder[];
  categories: Category[];
  progress: UserProgress;
  badges: UnlockedBadge[];
}
