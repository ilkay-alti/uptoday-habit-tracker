import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getContrastInk,
  templateToDraft,
} from '@/components/habit/templateHelpers';
import { HabitIconBadge } from '@/components/ui/HabitIconBadge';
import { HairlineSwitch } from '@/components/ui/HairlineSwitch';
import { MonoText } from '@/components/ui/MonoText';
import { TactileCard } from '@/components/ui/TactileCard';
import { SEED_TEMPLATES } from '@/data/seedTemplates';
import type {
  HabitType,
  IconKind,
  QuitSubmode,
  ScheduleType,
  TimerStyle,
  TrackingMode,
} from '@/data/types';
import { toDateKey } from '@/domain/dateUtils';
import { useI18n } from '@/i18n';
import { canCreateMoreHabits, getMaxReminders } from '@/services/monetization';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import {
  fontFamilies,
  hexToRgba,
  MATRIX_INK_COLORS,
  radii,
  spacing,
  typography,
} from '@/theme/tokens';

const PICKER_ICONS = [
  'terminal', 'droplet', 'dumbbell', 'hourglass', 'moon', 'footprints',
  'coffee', 'ban', 'book-open', 'flame', 'wind', 'heart',
  'zap', 'target', 'wallet', 'shield', 'sun', 'apple',
  'code', 'music', 'pen-tool', 'timer', 'activity', 'sparkles',
] as const;

const PICKER_EMOJIS = [
  '💻', '💧', '🏋️', '⏳', '🌙', '🚶',
  '☕', '🚫', '📚', '🔥', '🧘', '❤️',
  '⚡', '🎯', '💰', '🛡️', '☀️', '🥗',
  '🧠', '🎸', '✍️', '🍅', '💪', '✨',
] as const;

const UNIT_CHIPS = ['L', 'ml', 'km', 'kg', 'hrs'] as const;
const PRECISION_OPTIONS = [1, 0.1, 0.25, 0.01] as const;
const STEP_OPTIONS = [1, 2, 5] as const;
const MILESTONES = [null, 7, 14, 21, 30, 60, 100] as const;
const REMINDER_PRESETS = ['07:30', '09:00', '12:30', '17:00', '19:30', '21:00'] as const;

const ROW_TOP = MATRIX_INK_COLORS.slice(0, 7);
const ROW_MID = MATRIX_INK_COLORS.slice(7, 14);
const ROW_BOTTOM = MATRIX_INK_COLORS.slice(14, 21);

export default function CreateEditHabitModal() {
  const { t, locale, dict } = useI18n();
  const insets = useSafeAreaInsets();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const { editId, templateId } = useLocalSearchParams<{
    editId?: string;
    templateId?: string;
  }>();

  const habits = useHabitStore((s) => s.habits);
  const archivedHabits = useHabitStore((s) => s.archivedHabits);
  const remindersAll = useHabitStore((s) => s.reminders);
  const categories = useHabitStore((s) => s.categories);
  const saveHabit = useHabitStore((s) => s.saveHabit);
  const createCategory = useHabitStore((s) => s.createCategory);
  const freezeTokens = useGamificationStore((s) => s.freezeTokens);
  const isPro = useMonetizationStore((s) => s.isPro);

  const existing = useMemo(() => {
    if (!editId) return null;
    return [...habits, ...archivedHabits].find((h) => h.id === editId) ?? null;
  }, [archivedHabits, editId, habits]);

  const initialTemplate = useMemo(() => {
    if (!templateId || existing) return null;
    const tpl = SEED_TEMPLATES.find((x) => x.id === templateId);
    if (!tpl) return null;
    return templateToDraft(tpl, locale, 'ICON', categories);
  }, [categories, existing, locale, templateId]);

  const isEditing = Boolean(existing);

  const [title, setTitle] = useState(existing?.title ?? initialTemplate?.title ?? '');
  const [description, setDescription] = useState(
    existing?.description ?? initialTemplate?.description ?? ''
  );
  const [iconKind, setIconKind] = useState<IconKind>(
    existing?.iconKind ?? initialTemplate?.iconKind ?? 'ICON'
  );
  const [iconValue, setIconValue] = useState(
    existing?.iconValue ?? initialTemplate?.iconValue ?? 'terminal'
  );
  const [iconPickerOpen, setIconPickerOpen] = useState(false);

  const [color, setColor] = useState(
    existing?.color ?? initialTemplate?.color ?? MATRIX_INK_COLORS[0]!.hex
  );
  const [habitType, setHabitType] = useState<HabitType>(
    existing?.type ?? initialTemplate?.type ?? 'BUILD'
  );
  const [quitSubmode, setQuitSubmode] = useState<QuitSubmode>(
    existing?.quitSubmode ?? initialTemplate?.quitSubmode ?? 'ABSTAIN'
  );
  const [trackingMode, setTrackingMode] = useState<TrackingMode>(
    existing?.trackingMode ?? initialTemplate?.trackingMode ?? 'DURATION'
  );

  const [countGoal, setCountGoal] = useState(
    String(
      existing && existing.trackingMode === 'COUNT'
        ? existing.targetValue
        : initialTemplate?.trackingMode === 'COUNT'
          ? initialTemplate.targetValue
          : 3
    )
  );
  const [measureGoal, setMeasureGoal] = useState(
    String(
      existing && existing.trackingMode === 'MEASURE'
        ? existing.targetValue
        : initialTemplate?.trackingMode === 'MEASURE'
          ? initialTemplate.targetValue
          : 2.5
    )
  );
  const [unit, setUnit] = useState(
    existing?.unit ?? initialTemplate?.unit ?? (trackingMode === 'MEASURE' ? 'L' : 'sets')
  );
  const [precision, setPrecision] = useState(
    existing?.decimalPrecision ?? initialTemplate?.decimalPrecision ?? 0.25
  );
  const [quickStep, setQuickStep] = useState(
    existing?.quickStep ?? initialTemplate?.quickStep ?? 1
  );
  const [presetInputs, setPresetInputs] = useState<[string, string, string]>(() => {
    const src = existing?.presets ?? initialTemplate?.presets ?? [];
    if (src.length >= 3) {
      return [String(src[0]), String(src[1]), String(src[2])];
    }
    return ['0.25', '0.5', '1.0'];
  });

  const [durationMinutes, setDurationMinutes] = useState(() => {
    if (existing?.trackingMode === 'DURATION') return Math.max(1, Math.round(existing.targetValue));
    if (initialTemplate?.trackingMode === 'DURATION') {
      return Math.max(1, Math.round(initialTemplate.targetValue));
    }
    return 45;
  });
  const [timerStyle, setTimerStyle] = useState<TimerStyle>(
    existing?.timerStyle ?? initialTemplate?.timerStyle ?? 'POMODORO'
  );
  const [autoLogTimer, setAutoLogTimer] = useState(existing?.autoLogTimer ?? false);
  const [keepAwake, setKeepAwake] = useState(existing?.keepScreenAwake ?? true);

  const [badDayEnabled, setBadDayEnabled] = useState(
    existing?.minViableGoal !== null && existing?.minViableGoal !== undefined
      ? true
      : initialTemplate?.minViableGoal !== null && initialTemplate?.minViableGoal !== undefined
  );
  const [badDayValue, setBadDayValue] = useState(
    String(existing?.minViableGoal ?? initialTemplate?.minViableGoal ?? 15)
  );

  const [graceEnabled, setGraceEnabled] = useState(
    (existing?.graceLimit ?? initialTemplate?.graceLimit ?? 0) > 0
  );
  const [graceLimit, setGraceLimit] = useState(
    existing?.graceLimit ?? initialTemplate?.graceLimit ?? 1
  );
  const [moneyEnabled, setMoneyEnabled] = useState(
    (existing?.moneySavedPerDay ?? 0) > 0
  );
  const [moneyAmount, setMoneyAmount] = useState(
    String(existing?.moneySavedPerDay ?? 120)
  );
  const [triggerNote, setTriggerNote] = useState(
    existing?.triggerNote ?? ''
  );

  // Advanced options
  const [advancedOpen, setAdvancedOpen] = useState(isEditing || trackingMode === 'DURATION');
  const [scheduleType, setScheduleType] = useState<ScheduleType>(
    existing?.scheduleType ?? initialTemplate?.scheduleType ?? 'DAILY'
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    existing?.scheduleConfig.weekdays ?? initialTemplate?.scheduleConfig?.weekdays ?? [1, 2, 3, 4, 5]
  );
  const [weeklyQuota, setWeeklyQuota] = useState(
    existing?.scheduleConfig.weeklyQuota ?? initialTemplate?.scheduleConfig?.weeklyQuota ?? 3
  );
  const [monthlyQuota, setMonthlyQuota] = useState(
    existing?.scheduleConfig.monthlyQuota ?? initialTemplate?.scheduleConfig?.monthlyQuota ?? 12
  );
  const [intervalDays, setIntervalDays] = useState(
    existing?.scheduleConfig.intervalDays ?? initialTemplate?.scheduleConfig?.intervalDays ?? 2
  );
  const [streakGoal, setStreakGoal] = useState<number | null>(existing?.streakGoal ?? 21);
  const [autoFreeze, setAutoFreeze] = useState(existing?.autoFreeze ?? false);

  const existingTimes = useMemo(
    () =>
      existing
        ? remindersAll.filter((r) => r.habitId === existing.id).map((r) => r.timeHhmm)
        : [],
    [existing, remindersAll]
  );
  const [remindersEnabled, setRemindersEnabled] = useState(existingTimes.length > 0);
  const [reminderTimes, setReminderTimes] = useState<string[]>(
    existingTimes.length > 0 ? existingTimes : ['21:00']
  );
  const [addingTime, setAddingTime] = useState(false);
  const [quietReminder, setQuietReminder] = useState(existing?.quietReminderWhenDone ?? true);

  const [selectedCats, setSelectedCats] = useState<string[]>(
    existing?.categoryIds ?? initialTemplate?.categoryIds ?? []
  );
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const accent = habitType === 'QUIT' ? palette.coral : color;
  const ctaTextColor = getContrastInk(accent);

  const durHours = Math.floor(durationMinutes / 60);
  const durMins = durationMinutes % 60;

  const handleToggleWeekday = (iso: number) => {
    setWeekdays((prev) => {
      if (prev.includes(iso)) {
        return prev.length > 1 ? prev.filter((d) => d !== iso) : prev;
      }
      return [...prev, iso].sort();
    });
  };

  const handleAddReminderTime = (time: string) => {
    setAddingTime(false);
    if (reminderTimes.includes(time)) return;
    const maxAllowed = getMaxReminders(isPro);
    if (reminderTimes.length >= maxAllowed) {
      Alert.alert(t('create.freeLimitTitle'), t('create.reminderLimitBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('paywall.badge'), onPress: () => router.push('/modals/paywall') },
      ]);
      return;
    }
    setReminderTimes((prev) => [...prev, time].sort());
  };

  const handleCreateCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const created = await createCategory(trimmed);
    setSelectedCats((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
    setNewCatName('');
    setAddingCat(false);
  };

  const handleSwitchIconKind = (kind: IconKind) => {
    setIconKind(kind);
    setIconValue(kind === 'EMOJI' ? PICKER_EMOJIS[0] : PICKER_ICONS[0]);
  };

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    if (!isEditing && !canCreateMoreHabits(habits.length, isPro)) {
      Alert.alert(t('create.freeLimitTitle'), t('create.freeLimitBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('paywall.badge'), onPress: () => router.push('/modals/paywall') },
      ]);
      return;
    }

    const effectiveMode: TrackingMode =
      habitType === 'QUIT' && quitSubmode === 'ABSTAIN' ? 'BINARY' : trackingMode;

    let targetValue = 1;
    let resolvedUnit: string | null = null;
    let presets: number[] = [];

    if (habitType === 'QUIT' && quitSubmode === 'ABSTAIN') {
      targetValue = 0;
    } else if (effectiveMode === 'DURATION') {
      targetValue = Math.max(1, durationMinutes);
      resolvedUnit = 'min';
      if (habitType === 'QUIT') presets = [5, 15];
    } else if (effectiveMode === 'MEASURE') {
      targetValue = Math.max(0.01, Number(measureGoal.replace(',', '.')) || 2.5);
      resolvedUnit = unit.trim() || 'L';
      presets = presetInputs
        .map((p) => Number(p.replace(',', '.')))
        .filter((n) => !Number.isNaN(n) && n > 0)
        .slice(0, 3);
    } else if (effectiveMode === 'COUNT') {
      targetValue = Math.max(1, Math.round(Number(countGoal) || 1));
      resolvedUnit = unit.trim() || null;
      if (habitType === 'QUIT') presets = [1];
    }

    const minViableNum =
      habitType === 'BUILD' && effectiveMode !== 'BINARY' && badDayEnabled
        ? Math.max(0, Number(badDayValue.replace(',', '.')) || 0)
        : null;

    const scheduleConfig =
      scheduleType === 'WEEKDAYS'
        ? { weekdays }
        : scheduleType === 'WEEKLY_QUOTA'
          ? { weeklyQuota }
          : scheduleType === 'MONTHLY_QUOTA'
            ? { monthlyQuota }
            : scheduleType === 'EVERY_X_DAYS'
              ? {
                  intervalDays,
                  anchorDate: existing?.scheduleConfig.anchorDate ?? toDateKey(),
                }
              : {};

    await saveHabit({
      id: existing?.id,
      title: trimmedTitle,
      description: description.trim() || null,
      iconKind,
      iconValue,
      color,
      type: habitType,
      quitSubmode: habitType === 'QUIT' ? quitSubmode : null,
      trackingMode: effectiveMode,
      targetValue,
      unit: resolvedUnit,
      decimalPrecision: effectiveMode === 'MEASURE' ? precision : 1,
      quickStep:
        effectiveMode === 'COUNT'
          ? quickStep
          : effectiveMode === 'MEASURE'
            ? presets[0] ?? 0.25
            : effectiveMode === 'DURATION'
              ? 5
              : 1,
      presets,
      minViableGoal: minViableNum,
      graceLimit: habitType === 'QUIT' && quitSubmode === 'MAX_LIMIT' && graceEnabled ? graceLimit : null,
      timerStyle,
      autoLogTimer,
      keepScreenAwake: keepAwake,
      moneySavedPerDay:
        habitType === 'QUIT' && moneyEnabled
          ? Math.max(0, Number(moneyAmount.replace(',', '.')) || 0)
          : null,
      triggerNote: habitType === 'QUIT' ? triggerNote.trim() || null : null,
      scheduleType,
      scheduleConfig,
      streakGoal,
      autoFreeze,
      quietReminderWhenDone: quietReminder,
      categoryIds: selectedCats,
      reminderTimes: remindersEnabled ? reminderTimes : [],
    });

    if (isEditing) {
      router.back();
    } else if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace('/(tabs)');
    }
  };

  const renderSwatchRow = (row: typeof ROW_TOP) => (
    <View style={styles.swatchRow}>
      {row.map((sw) => {
        const selected = color.toUpperCase() === sw.hex.toUpperCase();
        return (
          <Pressable
            key={sw.id}
            onPress={() => setColor(sw.hex)}
            style={[
              styles.swatchOuter,
              selected && { borderColor: palette.textPrimary },
            ]}
            accessibilityLabel={sw.name}
          >
            <View style={[styles.swatchFill, { backgroundColor: sw.hex }]} />
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: palette.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Modal Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(14, insets.top),
            borderBottomColor: palette.borderSubtle,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.headerSide}>
          <Text style={[typography.body, { color: palette.textSecondary }]}>
            {t('common.cancel')}
          </Text>
        </Pressable>
        <Text style={[typography.heading, { color: palette.textPrimary }]}>
          {isEditing ? t('create.titleEdit') : t('create.titleNew')}
        </Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!isEditing ? (
          <Pressable
            onPress={() => router.replace('/modals/templates')}
            style={[
              styles.templateBar,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('create.browseTemplates')}
            </Text>
          </Pressable>
        ) : null}

        {/* Icon / Emoji Picker Row */}
        <View style={styles.iconRow}>
          <Pressable
            onPress={() => setIconPickerOpen((o) => !o)}
            style={styles.iconPreview}
          >
            <HabitIconBadge
              iconKind={iconKind}
              iconValue={iconValue}
              color={accent}
              size={22}
              boxed
            />
          </Pressable>

          <View
            style={[
              styles.segWrap,
              { backgroundColor: palette.recessed, borderColor: palette.border },
            ]}
          >
            {(['ICON', 'EMOJI'] as const).map((k) => {
              const active = iconKind === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => handleSwitchIconKind(k)}
                  style={[
                    styles.segMini,
                    active && { backgroundColor: palette.active },
                  ]}
                >
                  <MonoText
                    variant="small"
                    style={{ color: active ? palette.textPrimary : palette.textSecondary }}
                  >
                    {k === 'ICON' ? t('create.icon') : t('create.emoji')}
                  </MonoText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {iconPickerOpen ? (
          <TactileCard variant="recessed" style={styles.pickerGrid}>
            {(iconKind === 'ICON' ? PICKER_ICONS : PICKER_EMOJIS).map((item) => {
              const selected = iconValue === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => {
                    setIconValue(item);
                    setIconPickerOpen(false);
                  }}
                  style={[
                    styles.pickerCell,
                    {
                      backgroundColor: selected ? hexToRgba(accent, 0.16) : palette.surface,
                      borderColor: selected ? accent : palette.border,
                    },
                  ]}
                >
                  <HabitIconBadge
                    iconKind={iconKind}
                    iconValue={item}
                    color={selected ? accent : palette.textSecondary}
                    size={16}
                  />
                </Pressable>
              );
            })}
          </TactileCard>
        ) : null}

        {/* Title & Description */}
        <View style={[styles.inputsStack, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={t('create.namePlaceholder')}
            placeholderTextColor={palette.textMuted}
            style={[styles.input, { color: palette.textPrimary }]}
            maxLength={40}
          />
          <View style={[styles.inputDivider, { backgroundColor: palette.border }]} />
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder={t('create.descPlaceholder')}
            placeholderTextColor={palette.textMuted}
            style={[styles.input, { color: palette.textPrimary }]}
            maxLength={80}
          />
        </View>

        {/* 21 Unique Calm Color Swatches (3x7) */}
        <View style={[styles.colorCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <MonoText variant="label" style={{ color: palette.textSecondary }}>
            {t('create.matrixColor')}
          </MonoText>
          <View style={styles.swatchGrid}>
            {renderSwatchRow(ROW_TOP)}
            {renderSwatchRow(ROW_MID)}
            {renderSwatchRow(ROW_BOTTOM)}
          </View>
        </View>

        {/* Build vs Quit Switcher */}
        <View
          style={[
            styles.typeRow,
            { backgroundColor: palette.recessed, borderColor: palette.border },
          ]}
        >
          {(['BUILD', 'QUIT'] as const).map((ty) => {
            const active = habitType === ty;
            return (
              <Pressable
                key={ty}
                onPress={() => setHabitType(ty)}
                style={[
                  styles.typeBtn,
                  active && {
                    backgroundColor: ty === 'QUIT' ? hexToRgba(palette.coral, 0.16) : palette.active,
                    borderColor: ty === 'QUIT' ? palette.coral : palette.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeBtnText,
                    { color: active ? palette.textPrimary : palette.textSecondary },
                  ]}
                >
                  {ty === 'BUILD' ? t('create.typeBuild') : t('create.typeQuit')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Quit Submode Switcher */}
        {habitType === 'QUIT' ? (
          <View
            style={[
              styles.typeRow,
              { backgroundColor: palette.recessed, borderColor: palette.border },
            ]}
          >
            {(['ABSTAIN', 'MAX_LIMIT'] as const).map((sm) => {
              const active = quitSubmode === sm;
              return (
                <Pressable
                  key={sm}
                  onPress={() => setQuitSubmode(sm)}
                  style={[
                    styles.typeBtn,
                    active && {
                      backgroundColor: hexToRgba(palette.coral, 0.14),
                      borderColor: palette.coral,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.subBtnText,
                      { color: active ? palette.textPrimary : palette.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {sm === 'ABSTAIN' ? t('create.quitAbstain') : t('create.quitMaxLimit')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* Tracking Mode Switcher (hidden for QUIT ABSTAIN) */}
        {!(habitType === 'QUIT' && quitSubmode === 'ABSTAIN') ? (
          <View style={styles.fieldBlock}>
            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('create.trackingMode')}
            </MonoText>
            <View style={styles.modeRow}>
              {(
                [
                  ['BINARY', t('create.modeBinary')],
                  ['COUNT', t('create.modeCount')],
                  ['MEASURE', t('create.modeMeasure')],
                  ['DURATION', t('create.modeTimer')],
                ] as const
              ).map(([mode, label]) => {
                const active = trackingMode === mode;
                return (
                  <Pressable
                    key={mode}
                    onPress={() => {
                      setTrackingMode(mode);
                      if (mode === 'MEASURE' && (unit === 'sets' || unit === 'min')) {
                        setUnit('L');
                      }
                      if (mode === 'COUNT' && (unit === 'L' || unit === 'min')) {
                        setUnit(habitType === 'QUIT' ? 'coffees' : 'sets');
                      }
                    }}
                    style={[
                      styles.modeBtn,
                      {
                        backgroundColor: active ? hexToRgba(accent, 0.1) : palette.surface,
                        borderColor: active ? accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeBtnText,
                        { color: active ? palette.textPrimary : palette.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* DYNAMIC CENTER PANEL */}
        {habitType === 'BUILD' && trackingMode === 'COUNT' ? (
          <TactileCard style={styles.panel}>
            <View style={styles.twoCol}>
              <View style={styles.col}>
                <MonoText variant="label" style={{ color: palette.textSecondary }}>
                  {t('create.dailyGoal')}
                </MonoText>
                <TextInput
                  value={countGoal}
                  onChangeText={setCountGoal}
                  keyboardType="number-pad"
                  style={[styles.monoInput, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
                />
              </View>
              <View style={styles.col}>
                <MonoText variant="label" style={{ color: palette.textSecondary }}>
                  {t('create.unit')}
                </MonoText>
                <TextInput
                  value={unit}
                  onChangeText={setUnit}
                  placeholder="sets"
                  placeholderTextColor={palette.textSecondary}
                  style={[styles.monoInput, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
                />
              </View>
            </View>

            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('create.quickStep')}
            </MonoText>
            <View style={styles.chipRow}>
              {STEP_OPTIONS.map((s) => {
                const active = quickStep === s;
                return (
                  <Pressable
                    key={s}
                    onPress={() => setQuickStep(s)}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: active ? hexToRgba(accent, 0.12) : palette.recessed,
                        borderColor: active ? accent : palette.border,
                      },
                    ]}
                  >
                    <MonoText style={{ color: active ? accent : palette.textSecondary }}>
                      +{s}
                    </MonoText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={[typography.body, { color: palette.textPrimary }]}>
                  {t('create.badDayMin')}{' '}
                  <MonoText style={{ color: accent }}>{badDayValue}</MonoText>
                </Text>
                <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                  {t('create.badDayHint')}
                </Text>
              </View>
              <HairlineSwitch value={badDayEnabled} activeColor={accent} onValueChange={setBadDayEnabled} />
            </View>
            {badDayEnabled ? (
              <TextInput
                value={badDayValue}
                onChangeText={setBadDayValue}
                keyboardType="decimal-pad"
                style={[styles.monoInput, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
              />
            ) : null}
          </TactileCard>
        ) : null}

        {habitType === 'BUILD' && trackingMode === 'MEASURE' ? (
          <TactileCard style={styles.panel}>
            <View style={styles.twoCol}>
              <View style={styles.col}>
                <MonoText variant="label" style={{ color: palette.textSecondary }}>
                  {t('create.dailyGoal')}
                </MonoText>
                <TextInput
                  value={measureGoal}
                  onChangeText={setMeasureGoal}
                  keyboardType="decimal-pad"
                  style={[styles.monoInput, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
                />
              </View>
              <View style={styles.col}>
                <MonoText variant="label" style={{ color: palette.textSecondary }}>
                  {t('create.unit')}
                </MonoText>
                <TextInput
                  value={unit}
                  onChangeText={setUnit}
                  style={[styles.monoInput, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
                />
              </View>
            </View>

            <View style={styles.chipRow}>
              {UNIT_CHIPS.map((u) => {
                const active = unit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => setUnit(u)}
                    style={[
                      styles.smallChip,
                      {
                        backgroundColor: active ? hexToRgba(accent, 0.14) : palette.recessed,
                        borderColor: active ? accent : palette.border,
                      },
                    ]}
                  >
                    <MonoText variant="small" style={{ color: active ? accent : palette.textSecondary }}>
                      {u}
                    </MonoText>
                  </Pressable>
                );
              })}
            </View>

            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('create.decimalPrecision')}
            </MonoText>
            <View style={styles.chipRow}>
              {PRECISION_OPTIONS.map((p) => {
                const active = precision === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPrecision(p)}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: active ? hexToRgba(accent, 0.12) : palette.recessed,
                        borderColor: active ? accent : palette.border,
                      },
                    ]}
                  >
                    <MonoText variant="small" style={{ color: active ? accent : palette.textSecondary }}>
                      {p}
                    </MonoText>
                  </Pressable>
                );
              })}
            </View>

            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('create.quickPresets')}
            </MonoText>
            <View style={styles.threeCol}>
              {presetInputs.map((val, idx) => (
                <TextInput
                  key={`pr-${idx}`}
                  value={val}
                  onChangeText={(next) => {
                    const copy: [string, string, string] = [...presetInputs];
                    copy[idx] = next;
                    setPresetInputs(copy);
                  }}
                  keyboardType="decimal-pad"
                  style={[
                    styles.monoInput,
                    styles.centerText,
                    { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary },
                  ]}
                />
              ))}
            </View>
            <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
              {t('create.appearsOnCard')}
            </Text>

            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={[typography.body, { color: palette.textPrimary }]}>
                  {t('create.badDayMin')}{' '}
                  <MonoText style={{ color: accent }}>
                    {badDayValue} {unit}
                  </MonoText>
                </Text>
              </View>
              <HairlineSwitch value={badDayEnabled} activeColor={accent} onValueChange={setBadDayEnabled} />
            </View>
            {badDayEnabled ? (
              <TextInput
                value={badDayValue}
                onChangeText={setBadDayValue}
                keyboardType="decimal-pad"
                style={[styles.monoInput, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
              />
            ) : null}
          </TactileCard>
        ) : null}

        {habitType === 'BUILD' && trackingMode === 'DURATION' ? (
          <TactileCard style={styles.panel}>
            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {t('create.targetDuration')}
              </Text>
              <View
                style={[
                  styles.durationBox,
                  { backgroundColor: palette.recessed, borderColor: palette.border },
                ]}
              >
                <Pressable onPress={() => setDurationMinutes((m) => Math.max(5, m - 5))} hitSlop={8}>
                  <Minus size={14} color={palette.textSecondary} />
                </Pressable>
                <MonoText variant="medium" style={{ color: palette.textPrimary }}>
                  {String(durHours).padStart(2, '0')}h : {String(durMins).padStart(2, '0')}m
                </MonoText>
                <Pressable onPress={() => setDurationMinutes((m) => Math.min(480, m + 5))} hitSlop={8}>
                  <Plus size={14} color={palette.textSecondary} />
                </Pressable>
              </View>
            </View>

            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('create.timerStyle')}
            </MonoText>
            <View style={styles.chipRow}>
              {(
                [
                  ['COUNTDOWN', t('create.styleCountdown')],
                  ['STOPWATCH', t('create.styleStopwatch')],
                  ['POMODORO', t('create.stylePomodoro')],
                ] as const
              ).map(([st, label]) => {
                const active = timerStyle === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setTimerStyle(st)}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: active ? hexToRgba(accent, 0.12) : palette.recessed,
                        borderColor: active ? accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? accent : palette.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={[typography.body, { color: palette.textPrimary }]}>
                  {t('create.badDayMin')}{' '}
                  <MonoText style={{ color: accent }}>{badDayValue} min</MonoText>
                </Text>
                <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                  {t('create.badDayHint')}
                </Text>
              </View>
              <HairlineSwitch value={badDayEnabled} activeColor={accent} onValueChange={setBadDayEnabled} />
            </View>

            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {t('create.autoCompleteTimer')}
              </Text>
              <HairlineSwitch value={autoLogTimer} activeColor={accent} onValueChange={setAutoLogTimer} />
            </View>

            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {t('create.keepAwake')}
              </Text>
              <HairlineSwitch value={keepAwake} activeColor={accent} onValueChange={setKeepAwake} />
            </View>
          </TactileCard>
        ) : null}

        {habitType === 'QUIT' ? (
          <TactileCard style={styles.panel}>
            {quitSubmode === 'MAX_LIMIT' ? (
              <>
                <View style={styles.twoCol}>
                  <View style={styles.col}>
                    <MonoText variant="label" style={{ color: palette.textSecondary }}>
                      {t('create.maxAllowed')}
                    </MonoText>
                    <View
                      style={[
                        styles.stepperBox,
                        { backgroundColor: palette.recessed, borderColor: palette.border },
                      ]}
                    >
                      <Pressable
                        onPress={() => {
                          if (trackingMode === 'DURATION') {
                            setDurationMinutes((m) => Math.max(5, m - 5));
                          } else {
                            setCountGoal((c) => String(Math.max(1, (Number(c) || 1) - 1)));
                          }
                        }}
                        hitSlop={8}
                      >
                        <Minus size={15} color={palette.textSecondary} />
                      </Pressable>
                      <MonoText variant="medium" style={{ color: palette.textPrimary }}>
                        {trackingMode === 'DURATION' ? durationMinutes : countGoal}
                      </MonoText>
                      <Pressable
                        onPress={() => {
                          if (trackingMode === 'DURATION') {
                            setDurationMinutes((m) => m + 5);
                          } else {
                            setCountGoal((c) => String((Number(c) || 0) + 1));
                          }
                        }}
                        hitSlop={8}
                      >
                        <Plus size={15} color={palette.textSecondary} />
                      </Pressable>
                    </View>
                  </View>
                  <View style={styles.col}>
                    <MonoText variant="label" style={{ color: palette.textSecondary }}>
                      {t('create.unit')}
                    </MonoText>
                    <TextInput
                      value={trackingMode === 'DURATION' ? 'min' : unit}
                      onChangeText={setUnit}
                      editable={trackingMode !== 'DURATION'}
                      style={[
                        styles.monoInput,
                        {
                          backgroundColor: palette.recessed,
                          borderColor: palette.border,
                          color: palette.textPrimary,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.switchRow}>
                  <View style={styles.flex}>
                    <Text style={[typography.body, { color: palette.textPrimary }]}>
                      {t('create.graceLimit')}{' '}
                      <MonoText style={{ color: palette.amber }}>+{graceLimit}</MonoText>
                    </Text>
                    <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                      {t('create.graceHint')}
                    </Text>
                  </View>
                  <HairlineSwitch
                    value={graceEnabled}
                    activeColor={palette.amber}
                    onValueChange={setGraceEnabled}
                  />
                </View>
                {graceEnabled ? (
                  <View
                    style={[
                      styles.stepperBox,
                      {
                        backgroundColor: palette.recessed,
                        borderColor: palette.border,
                        alignSelf: 'flex-start',
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => setGraceLimit((g) => Math.max(1, g - (trackingMode === 'DURATION' ? 5 : 1)))}
                      hitSlop={8}
                    >
                      <Minus size={14} color={palette.textSecondary} />
                    </Pressable>
                    <MonoText variant="medium" style={{ color: palette.amber, minWidth: 28, textAlign: 'center' }}>
                      +{graceLimit}
                    </MonoText>
                    <Pressable
                      onPress={() => setGraceLimit((g) => g + (trackingMode === 'DURATION' ? 5 : 1))}
                      hitSlop={8}
                    >
                      <Plus size={14} color={palette.textSecondary} />
                    </Pressable>
                  </View>
                ) : null}
              </>
            ) : null}

            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={[typography.body, { color: palette.textPrimary }]}>
                  {t('create.moneySaved')}
                </Text>
                <MonoText variant="small" style={{ color: palette.accent }}>
                  {t('create.moneySavedUnit', { amount: moneyAmount })}
                </MonoText>
              </View>
              <HairlineSwitch
                value={moneyEnabled}
                activeColor={palette.accent}
                onValueChange={setMoneyEnabled}
              />
            </View>
            {moneyEnabled ? (
              <TextInput
                value={moneyAmount}
                onChangeText={setMoneyAmount}
                keyboardType="decimal-pad"
                style={[styles.monoInput, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
              />
            ) : null}

            <MonoText variant="label" style={{ color: palette.textSecondary }}>
              {t('create.triggerNote')}
            </MonoText>
            <TextInput
              value={triggerNote}
              onChangeText={setTriggerNote}
              placeholder={t('create.triggerPlaceholder')}
              placeholderTextColor={palette.textSecondary}
              style={[styles.input, { backgroundColor: palette.recessed, borderColor: palette.border, color: palette.textPrimary }]}
            />
          </TactileCard>
        ) : null}

        {/* EXPANDABLE ADVANCED OPTIONS */}
        <Pressable
          onPress={() => setAdvancedOpen((o) => !o)}
          style={[styles.advHeader, { borderTopColor: palette.borderSubtle }]}
        >
          <MonoText variant="label" style={{ color: palette.textSecondary }}>
            {t('create.advancedOptions')}
          </MonoText>
          {advancedOpen ? (
            <ChevronUp size={16} color={palette.textSecondary} />
          ) : (
            <ChevronDown size={16} color={palette.textSecondary} />
          )}
        </Pressable>

        {advancedOpen ? (
          <View style={styles.advBody}>
            {/* Repeat */}
            <View style={styles.advSection}>
              <View style={styles.rowBetween}>
                <Text style={[typography.body, { color: palette.textPrimary }]}>
                  {t('create.repeat')}
                </Text>
                {scheduleType === 'EVERY_X_DAYS' ? (
                  <MonoText variant="small" style={{ color: accent }}>
                    {t('create.everyXLabel', { count: intervalDays })}
                  </MonoText>
                ) : scheduleType === 'WEEKLY_QUOTA' ? (
                  <MonoText variant="small" style={{ color: accent }}>
                    {t('create.quotaWeekLabel', { count: weeklyQuota })}
                  </MonoText>
                ) : scheduleType === 'MONTHLY_QUOTA' ? (
                  <MonoText variant="small" style={{ color: accent }}>
                    {t('create.quotaMonthLabel', { count: monthlyQuota })}
                  </MonoText>
                ) : null}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {(
                  [
                    ['DAILY', t('create.repeatDaily')],
                    ['WEEKDAYS', t('create.repeatWeekdays')],
                    ['WEEKLY_QUOTA', t('create.repeatWeekly')],
                    ['MONTHLY_QUOTA', t('create.repeatMonthly')],
                    ['EVERY_X_DAYS', t('create.repeatEveryX')],
                  ] as const
                ).map(([st, label]) => {
                  const active = scheduleType === st;
                  return (
                    <Pressable
                      key={st}
                      onPress={() => setScheduleType(st)}
                      style={[
                        styles.smallChip,
                        {
                          backgroundColor: active ? hexToRgba(accent, 0.14) : palette.surface,
                          borderColor: active ? accent : palette.border,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: active ? accent : palette.textSecondary }]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {scheduleType === 'WEEKDAYS' ? (
                <View style={styles.chipRow}>
                  {[1, 2, 3, 4, 5, 6, 7].map((iso) => {
                    const active = weekdays.includes(iso);
                    return (
                      <Pressable
                        key={iso}
                        onPress={() => handleToggleWeekday(iso)}
                        style={[
                          styles.dayBtn,
                          {
                            backgroundColor: active ? hexToRgba(accent, 0.16) : palette.recessed,
                            borderColor: active ? accent : palette.border,
                          },
                        ]}
                      >
                        <MonoText variant="small" style={{ color: active ? accent : palette.textSecondary }}>
                          {dict.weekdaysNarrow[iso - 1]}
                        </MonoText>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {scheduleType === 'EVERY_X_DAYS' ||
              scheduleType === 'WEEKLY_QUOTA' ||
              scheduleType === 'MONTHLY_QUOTA' ? (
                <View
                  style={[
                    styles.stepperBox,
                    { backgroundColor: palette.recessed, borderColor: palette.border, alignSelf: 'flex-start' },
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      if (scheduleType === 'EVERY_X_DAYS') setIntervalDays((n) => Math.max(2, n - 1));
                      if (scheduleType === 'WEEKLY_QUOTA') setWeeklyQuota((n) => Math.max(1, n - 1));
                      if (scheduleType === 'MONTHLY_QUOTA') setMonthlyQuota((n) => Math.max(1, n - 1));
                    }}
                    hitSlop={8}
                  >
                    <Minus size={14} color={palette.textSecondary} />
                  </Pressable>
                  <MonoText variant="medium" style={{ color: palette.textPrimary, minWidth: 28, textAlign: 'center' }}>
                    {scheduleType === 'EVERY_X_DAYS'
                      ? intervalDays
                      : scheduleType === 'WEEKLY_QUOTA'
                        ? weeklyQuota
                        : monthlyQuota}
                  </MonoText>
                  <Pressable
                    onPress={() => {
                      if (scheduleType === 'EVERY_X_DAYS') setIntervalDays((n) => Math.min(30, n + 1));
                      if (scheduleType === 'WEEKLY_QUOTA') setWeeklyQuota((n) => Math.min(6, n + 1));
                      if (scheduleType === 'MONTHLY_QUOTA') setMonthlyQuota((n) => Math.min(28, n + 1));
                    }}
                    hitSlop={8}
                  >
                    <Plus size={14} color={palette.textSecondary} />
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* Streak & Protection */}
            <View style={[styles.advSection, { borderTopColor: palette.borderSubtle, borderTopWidth: 1, paddingTop: 12 }]}>
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {t('create.streakProtection')}
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}
              >
                {MILESTONES.map((goal) => {
                  const active = streakGoal === goal;
                  return (
                    <Pressable
                      key={goal === null ? 'none' : String(goal)}
                      onPress={() => setStreakGoal(goal)}
                      style={[
                        styles.smallChip,
                        {
                          backgroundColor: active ? hexToRgba(accent, 0.16) : palette.surface,
                          borderColor: active ? accent : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? accent : palette.textSecondary },
                        ]}
                      >
                        {goal === null ? t('common.none') : t('common.daysShort', { count: goal })}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.switchRow}>
                <MonoText variant="small" style={{ color: palette.amber }}>
                  {t('create.autoFreeze', { count: freezeTokens })}
                </MonoText>
                <HairlineSwitch
                  value={autoFreeze}
                  activeColor={palette.amber}
                  onValueChange={setAutoFreeze}
                />
              </View>
            </View>

            {/* Reminders */}
            <View style={[styles.advSection, { borderTopColor: palette.borderSubtle, borderTopWidth: 1, paddingTop: 12 }]}>
              <View style={styles.switchRow}>
                <Text style={[typography.body, { color: palette.textPrimary }]}>
                  {t('create.reminders')}
                </Text>
                <HairlineSwitch
                  value={remindersEnabled}
                  activeColor={accent}
                  onValueChange={setRemindersEnabled}
                />
              </View>

              {remindersEnabled ? (
                <>
                  <View style={styles.chipWrap}>
                    {reminderTimes.map((time) => (
                      <Pressable
                        key={time}
                        onPress={() =>
                          setReminderTimes((prev) => prev.filter((x) => x !== time))
                        }
                        style={[
                          styles.timePill,
                          { backgroundColor: palette.surface, borderColor: palette.border },
                        ]}
                      >
                        <MonoText variant="small" style={{ color: palette.textPrimary }}>
                          {time}
                        </MonoText>
                        <X size={12} color={palette.textSecondary} />
                      </Pressable>
                    ))}
                    <Pressable
                      onPress={() => setAddingTime((v) => !v)}
                      style={[
                        styles.addTimeBtn,
                        { borderColor: palette.border },
                      ]}
                    >
                      <MonoText variant="small" style={{ color: palette.textSecondary }}>
                        {t('create.addTime')}
                      </MonoText>
                    </Pressable>
                  </View>

                  {addingTime ? (
                    <View style={styles.chipWrap}>
                      {REMINDER_PRESETS.map((slot) => (
                        <Pressable
                          key={slot}
                          onPress={() => handleAddReminderTime(slot)}
                          style={[
                            styles.smallChip,
                            { backgroundColor: palette.recessed, borderColor: palette.border },
                          ]}
                        >
                          <MonoText variant="small" style={{ color: palette.textPrimary }}>
                            {slot}
                          </MonoText>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}

                  <Pressable
                    onPress={() => setQuietReminder((q) => !q)}
                    style={styles.checkRow}
                  >
                    <View
                      style={[
                        styles.checkBox,
                        {
                          borderColor: quietReminder ? accent : palette.border,
                          backgroundColor: quietReminder ? hexToRgba(accent, 0.14) : 'transparent',
                        },
                      ]}
                    >
                      {quietReminder ? <Check size={11} color={accent} strokeWidth={3} /> : null}
                    </View>
                    <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                      {t('create.staySilent')}
                    </Text>
                  </Pressable>
                </>
              ) : null}
            </View>

            {/* Categories */}
            <View style={[styles.advSection, { borderTopColor: palette.borderSubtle, borderTopWidth: 1, paddingTop: 12 }]}>
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {t('create.categories')}
              </Text>
              <View style={styles.chipWrap}>
                {categories.map((cat) => {
                  const active = selectedCats.includes(cat.id);
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() =>
                        setSelectedCats((prev) =>
                          prev.includes(cat.id)
                            ? prev.filter((x) => x !== cat.id)
                            : [...prev, cat.id]
                        )
                      }
                      style={[
                        styles.smallChip,
                        {
                          backgroundColor: active ? palette.active : palette.surface,
                          borderColor: active ? palette.textPrimary : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? palette.textPrimary : palette.textSecondary },
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={() => setAddingCat((v) => !v)}
                  style={[styles.addTimeBtn, { borderColor: palette.border }]}
                >
                  <MonoText variant="small" style={{ color: palette.textSecondary }}>
                    {t('create.newCategory')}
                  </MonoText>
                </Pressable>
              </View>

              {addingCat ? (
                <View style={styles.newCatRow}>
                  <TextInput
                    value={newCatName}
                    onChangeText={setNewCatName}
                    placeholder={t('create.newCategoryPlaceholder')}
                    placeholderTextColor={palette.textSecondary}
                    style={[
                      styles.input,
                      styles.flex,
                      {
                        backgroundColor: palette.recessed,
                        borderColor: palette.border,
                        color: palette.textPrimary,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={() => {
                      void handleCreateCategory();
                    }}
                    style={[styles.saveCatBtn, { backgroundColor: accent }]}
                  >
                    <Text style={[typography.bodySmall, { color: ctaTextColor }]}>
                      {t('common.add')}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* ONE Clean Sticky Bottom CTA (never overlaps Advanced Options) */}
      <View
        style={[
          styles.stickyFooter,
          {
            backgroundColor: palette.canvas,
            borderTopColor: palette.borderSubtle,
            paddingBottom: Math.max(14, insets.bottom),
          },
        ]}
      >
        <Pressable
          disabled={!title.trim()}
          onPress={() => {
            void handleSubmit();
          }}
          style={({ pressed }) => [
            styles.ctaBtn,
            { backgroundColor: accent, opacity: !title.trim() ? 0.45 : pressed ? 0.88 : 1 },
          ]}
        >
          <Text style={[styles.ctaText, { color: ctaTextColor }]}>
            {isEditing ? t('create.ctaSave') : t('create.ctaCreate')}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerSide: {
    minWidth: 64,
  },
  scrollContent: {
    padding: spacing.md,
    gap: 14,
    paddingBottom: spacing.xl,
  },
  templateBar: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconPreview: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  segWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radii.well,
    padding: 3,
    gap: 3,
  },
  segMini: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pickerCell: {
    width: 38,
    height: 38,
    borderRadius: radii.well,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputsStack: {
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  inputDivider: {
    height: 1,
    marginHorizontal: 14,
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: fontFamilies.sansMedium,
    fontSize: 14.5,
  },
  colorCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 14,
    gap: 10,
  },
  monoInput: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: fontFamilies.monoSemiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  centerText: {
    textAlign: 'center',
  },
  fieldBlock: {
    gap: 8,
  },
  swatchGrid: {
    gap: 6,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 6,
  },
  swatchOuter: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 2,
  },
  swatchFill: {
    flex: 1,
    borderRadius: 999,
  },
  typeRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radii.well,
    padding: 3,
    gap: 3,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13,
  },
  subBtnText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modeBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeBtnText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
  },
  panel: {
    gap: 11,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  threeCol: {
    flexDirection: 'row',
    gap: 8,
  },
  col: {
    flex: 1,
    gap: 5,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  chipScroll: {
    gap: 6,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallChip: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 11,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  durationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  advHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: 1,
  },
  advBody: {
    gap: 12,
  },
  advSection: {
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dayBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingVertical: 8,
    alignItems: 'center',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addTimeBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radii.well,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkBox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newCatRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  saveCatBtn: {
    borderRadius: radii.well,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  stickyFooter: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
  },
  ctaBtn: {
    borderRadius: radii.well + 2,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 14.5,
  },
});
