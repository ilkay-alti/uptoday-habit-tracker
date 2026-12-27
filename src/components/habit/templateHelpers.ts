import type {
  Category,
  HabitDraft,
  HabitTemplate,
  IconKind,
  Locale,
  TemplateCategory,
} from '@/data/types';

export function formatTemplateSpec(tpl: HabitTemplate, locale: Locale): string {
  const dayUnit = locale === 'tr' ? 'G' : 'D';
  const minUnit = locale === 'tr' ? 'dk' : 'm';

  if (tpl.scheduleType === 'EVERY_X_DAYS') {
    const interval = tpl.scheduleConfig?.intervalDays ?? 2;
    return `[${locale === 'tr' ? 'HER' : 'EVERY'} ${interval}${dayUnit}]`;
  }

  if (tpl.type === 'QUIT') {
    if (tpl.quitSubmode === 'ABSTAIN') {
      return `[${locale === 'tr' ? 'BIRAK · SIFIR' : 'QUIT · ABSTAIN'}]`;
    }
    const unit = tpl.unit === 'min' ? minUnit : (tpl.unit ?? '');
    const suffix = unit ? `${unit}`.toUpperCase() : '';
    return `[${locale === 'tr' ? 'SINIR · MAKS' : 'QUIT · MAX'} ${tpl.targetValue}${suffix}]`;
  }

  if (tpl.trackingMode === 'DURATION') {
    const label = locale === 'tr' ? 'SÜRE' : 'TIMER';
    return `[${label} · ${tpl.targetValue}${minUnit}]`;
  }

  if (tpl.trackingMode === 'MEASURE') {
    const label = locale === 'tr' ? 'ÖLÇÜ' : 'MEASURE';
    return `[${label} · ${tpl.targetValue}${tpl.unit ?? ''}]`;
  }

  if (tpl.trackingMode === 'COUNT') {
    const label = locale === 'tr' ? 'SAYAÇ' : 'COUNT';
    return `[${label} · ${tpl.targetValue}${tpl.unit ? ` ${tpl.unit}` : ''}]`;
  }

  return `[${locale === 'tr' ? 'EVET/HAYIR' : 'YES/NO'}]`;
}

export function filterTemplates(
  templates: readonly HabitTemplate[],
  category: TemplateCategory,
  query: string
): HabitTemplate[] {
  const q = query.trim().toLowerCase();
  return templates.filter((tpl) => {
    const catMatch =
      category === 'popular' ? Boolean(tpl.popular) : tpl.category === category;
    if (!catMatch && q.length === 0) return false;
    if (q.length === 0) return catMatch;
    return (
      tpl.titleEn.toLowerCase().includes(q) ||
      tpl.titleTr.toLowerCase().includes(q) ||
      tpl.descriptionEn.toLowerCase().includes(q) ||
      tpl.descriptionTr.toLowerCase().includes(q)
    );
  });
}

export function templateToDraft(
  tpl: HabitTemplate,
  locale: Locale,
  iconKind: IconKind,
  categories: readonly Category[]
): HabitDraft {
  const matchedCat = categories.find(
    (c) => c.name.toLowerCase() === tpl.defaultCategoryName.toLowerCase()
  );

  return {
    title: locale === 'tr' ? tpl.titleTr : tpl.titleEn,
    description: locale === 'tr' ? tpl.descriptionTr : tpl.descriptionEn,
    iconKind,
    iconValue: iconKind === 'EMOJI' ? tpl.emoji : tpl.iconName,
    color: tpl.color,
    type: tpl.type,
    quitSubmode: tpl.quitSubmode ?? null,
    trackingMode: tpl.trackingMode,
    targetValue: tpl.targetValue,
    unit: tpl.unit ?? null,
    decimalPrecision: tpl.decimalPrecision ?? 1,
    quickStep: tpl.quickStep ?? 1,
    presets: tpl.presets ? [...tpl.presets] : [],
    minViableGoal: tpl.minViableGoal ?? null,
    graceLimit: tpl.graceLimit ?? null,
    timerStyle: tpl.timerStyle ?? 'COUNTDOWN',
    autoLogTimer: true,
    keepScreenAwake: true,
    scheduleType: tpl.scheduleType,
    scheduleConfig: tpl.scheduleConfig ? { ...tpl.scheduleConfig } : {},
    streakGoal: null,
    autoFreeze: false,
    quietReminderWhenDone: true,
    categoryIds: matchedCat ? [matchedCat.id] : [],
    reminderTimes: [],
  };
}

export function getContrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#071911';
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#071911';
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.45 ? '#071911' : '#EFEFE9';
}
