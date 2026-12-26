export type BadgeCategory =
  | 'consistency'
  | 'deep_work'
  | 'planner'
  | 'mastery'
  | 'special';

export type BadgeId =
  | 'streak_7'
  | 'streak_30'
  | 'streak_100'
  | 'deep_work_10h'
  | 'deep_work_50h'
  | 'deep_work_100h'
  | 'first_task'
  | 'combo_master_5'
  | 'perfect_week'
  | 'first_spark'
  | 'rank_artisan'
  | 'night_owl'
  | 'early_bird'
  | 'phoenix_comeback'
  | 'critical_striker';

export interface BadgeDefinition {
  id: BadgeId;
  category: BadgeCategory;
  icon: string;
  targetValue: number;
  titleKey: string;
  descriptionKey: string;
}

export const BADGE_CATALOG: readonly BadgeDefinition[] = [
  // Consistency (3)
  {
    id: 'streak_7',
    category: 'consistency',
    icon: 'flame',
    targetValue: 7,
    titleKey: 'badges.streak_7.title',
    descriptionKey: 'badges.streak_7.description',
  },
  {
    id: 'streak_30',
    category: 'consistency',
    icon: 'flame',
    targetValue: 30,
    titleKey: 'badges.streak_30.title',
    descriptionKey: 'badges.streak_30.description',
  },
  {
    id: 'streak_100',
    category: 'consistency',
    icon: 'crown',
    targetValue: 100,
    titleKey: 'badges.streak_100.title',
    descriptionKey: 'badges.streak_100.description',
  },
  // Deep Work (3)
  {
    id: 'deep_work_10h',
    category: 'deep_work',
    icon: 'clock',
    targetValue: 600,
    titleKey: 'badges.deep_work_10h.title',
    descriptionKey: 'badges.deep_work_10h.description',
  },
  {
    id: 'deep_work_50h',
    category: 'deep_work',
    icon: 'hourglass',
    targetValue: 3000,
    titleKey: 'badges.deep_work_50h.title',
    descriptionKey: 'badges.deep_work_50h.description',
  },
  {
    id: 'deep_work_100h',
    category: 'deep_work',
    icon: 'zap',
    targetValue: 6000,
    titleKey: 'badges.deep_work_100h.title',
    descriptionKey: 'badges.deep_work_100h.description',
  },
  // Planner Mastery (3)
  {
    id: 'first_task',
    category: 'planner',
    icon: 'check-circle-2',
    targetValue: 1,
    titleKey: 'badges.first_task.title',
    descriptionKey: 'badges.first_task.description',
  },
  {
    id: 'combo_master_5',
    category: 'planner',
    icon: 'sparkles',
    targetValue: 5,
    titleKey: 'badges.combo_master_5.title',
    descriptionKey: 'badges.combo_master_5.description',
  },
  {
    id: 'perfect_week',
    category: 'planner',
    icon: 'calendar-check',
    targetValue: 7,
    titleKey: 'badges.perfect_week.title',
    descriptionKey: 'badges.perfect_week.description',
  },
  // Habit Mastery (2)
  {
    id: 'first_spark',
    category: 'mastery',
    icon: 'sparkle',
    targetValue: 1,
    titleKey: 'badges.first_spark.title',
    descriptionKey: 'badges.first_spark.description',
  },
  {
    id: 'rank_artisan',
    category: 'mastery',
    icon: 'award',
    targetValue: 10,
    titleKey: 'badges.rank_artisan.title',
    descriptionKey: 'badges.rank_artisan.description',
  },
  // Special (4)
  {
    id: 'night_owl',
    category: 'special',
    icon: 'moon',
    targetValue: 1,
    titleKey: 'badges.night_owl.title',
    descriptionKey: 'badges.night_owl.description',
  },
  {
    id: 'early_bird',
    category: 'special',
    icon: 'sunrise',
    targetValue: 1,
    titleKey: 'badges.early_bird.title',
    descriptionKey: 'badges.early_bird.description',
  },
  {
    id: 'phoenix_comeback',
    category: 'special',
    icon: 'refresh-cw',
    targetValue: 1,
    titleKey: 'badges.phoenix_comeback.title',
    descriptionKey: 'badges.phoenix_comeback.description',
  },
  {
    id: 'critical_striker',
    category: 'special',
    icon: 'swords',
    targetValue: 5,
    titleKey: 'badges.critical_striker.title',
    descriptionKey: 'badges.critical_striker.description',
  },
] as const;
