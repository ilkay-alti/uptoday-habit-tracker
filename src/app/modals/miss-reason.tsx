import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HairlineSwitch } from '@/components/ui/HairlineSwitch';
import { MonoText } from '@/components/ui/MonoText';
import type { MissReasonTag } from '@/data/types';
import { parseDateKey, toDateKey } from '@/domain/dateUtils';
import { calculateHabitTelemetry } from '@/domain/streakEngine';
import { useI18n } from '@/i18n';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';

const FRICTION_TAGS: readonly MissReasonTag[] = [
  'TIRED',
  'SCHEDULE_SHIFT',
  'NO_TIME',
  'FORGOT',
  'SICK',
  'LOW_ENERGY',
];

export default function MissReasonModal() {
  const { t, dict } = useI18n();
  const insets = useSafeAreaInsets();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const partialCounts = useSettingsStore((s) => s.partialCountsForStreak);
  const { habitId, date } = useLocalSearchParams<{ habitId: string; date?: string }>();

  const targetDate = date ?? toDateKey();
  const habits = useHabitStore((s) => s.habits);
  const archivedHabits = useHabitStore((s) => s.archivedHabits);
  const logs = useHabitStore((s) => s.logs);
  const logMissReason = useHabitStore((s) => s.logMissReason);
  const freezeTokens = useGamificationStore((s) => s.freezeTokens);

  const habit = useMemo(
    () => [...habits, ...archivedHabits].find((h) => h.id === habitId) ?? null,
    [archivedHabits, habitId, habits]
  );

  const existingLog = useMemo(
    () => logs.find((l) => l.habitId === habitId && l.date === targetDate) ?? null,
    [habitId, logs, targetDate]
  );

  const telemetry = useMemo(() => {
    if (!habit) return null;
    return calculateHabitTelemetry(
      habit,
      logs.filter((l) => l.habitId === habit.id),
      toDateKey(),
      { partialCountsForStreak: partialCounts }
    );
  }, [habit, logs, partialCounts]);

  const [selectedReason, setSelectedReason] = useState<MissReasonTag | null>(
    existingLog?.missReason ?? 'TIRED'
  );
  const [note, setNote] = useState(existingLog?.note ?? '');
  const [useFreeze, setUseFreeze] = useState(existingLog?.status === 'FROZEN');

  const dt = parseDateKey(targetDate);
  const isoIdx = (dt.getDay() + 6) % 7;
  const dateDisplay = `${dict.weekdaysUpperShort[isoIdx] ?? ''} ${dt.getDate()} ${dict.monthsShort[dt.getMonth()] ?? ''}`;

  const handleSave = async () => {
    if (!habitId) return;
    await logMissReason({
      habitId,
      date: targetDate,
      reason: selectedReason,
      note,
      useFreeze,
    });
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={styles.overlay}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Pressable style={styles.dismissArea} onPress={() => router.back()} />

      <View
        style={[
          styles.sheet,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            paddingBottom: Math.max(18, insets.bottom),
          },
        ]}
      >
        <View style={[styles.handle, { backgroundColor: palette.active }]} />

        <View style={styles.headerRow}>
          <Text
            style={[typography.title, styles.title, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {t('miss.title', { title: habit?.title ?? '' })}
          </Text>
          <MonoText variant="label" style={{ color: palette.textSecondary }}>
            {dateDisplay}
          </MonoText>
        </View>
        <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
          {t('miss.subtitle')}
        </Text>

        {/* 2x3 Friction Tags */}
        <View style={styles.tagsGrid}>
          {FRICTION_TAGS.map((tag) => {
            const active = selectedReason === tag;
            return (
              <Pressable
                key={tag}
                onPress={() => setSelectedReason(active ? null : tag)}
                style={[
                  styles.tagCard,
                  {
                    backgroundColor: active ? palette.tintCoral : palette.recessed,
                    borderColor: active ? palette.coral : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tagText,
                    { color: active ? palette.textPrimary : palette.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {t(`miss.tags.${tag}`)}
                </Text>
                {active ? (
                  <View style={[styles.signalDot, { backgroundColor: palette.coral }]} />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t('miss.notePlaceholder')}
          placeholderTextColor={palette.textSecondary}
          style={[
            styles.noteInput,
            {
              backgroundColor: palette.recessed,
              borderColor: palette.border,
              color: palette.textPrimary,
            },
          ]}
          maxLength={140}
        />

        {/* Amber Streak Freeze Protection Box */}
        <View
          style={[
            styles.freezeBox,
            {
              backgroundColor: hexToRgba(palette.amber, 0.06),
              borderColor: palette.amber,
            },
          ]}
        >
          <View style={styles.freezeTextCol}>
            <Text style={[typography.body, { color: palette.textPrimary, fontFamily: fontFamilies.sansSemiBold }]}>
              {t('miss.protectTitle', { count: telemetry?.currentStreak ?? 0 })}
            </Text>
            <MonoText variant="small" style={{ color: palette.amber, fontSize: 11 }}>
              {freezeTokens > 0
                ? t('miss.protectSub', { left: freezeTokens })
                : t('miss.noTokens')}
            </MonoText>
          </View>

          <HairlineSwitch
            value={useFreeze}
            activeColor={palette.amber}
            disabled={freezeTokens <= 0 && !useFreeze}
            onValueChange={setUseFreeze}
          />
        </View>

        <Pressable
          onPress={() => {
            void handleSave();
          }}
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: palette.accent, opacity: pressed ? 0.88 : 1 },
          ]}
        >
          <Text style={[styles.saveBtnText, { color: palette.onAccent }]}>
            {t('miss.saveCta')}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: radii.card + 4,
    borderTopRightRadius: radii.card + 4,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    gap: 12,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    flexShrink: 1,
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagCard: {
    width: '48.5%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  tagText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13,
  },
  signalDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13.5,
  },
  freezeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 10,
  },
  freezeTextCol: {
    flex: 1,
    gap: 2,
  },
  saveBtn: {
    borderRadius: radii.well + 2,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 14.5,
  },
});
