import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Crown, Lock, Sparkles, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FRAME_CATALOG } from '@/catalog/frames';
import { PALETTE_CATALOG } from '@/catalog/palettes';
import { HABIT_ICON_KEYS, HabitIcon } from '@/components/ui/HabitIcon';
import { getInventoryState } from '@/db/repositories/economyRepo';
import {
  createHabit,
  getActiveHabitsDashboard,
  getHabitDetail,
  updateHabit,
} from '@/db/repositories/habitsRepo';
import { isItemUnlocked } from '@/engine/entitlements';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, typography } from '@/theme/tokens';

const MINUTE_PRESETS = [15, 30, 45, 60, 90] as const;
const WEEKLY_PRESETS = [3, 4, 5, 6, 7] as const;

export default function HabitCreateEditModal() {
  const { t } = useTranslation();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const isEditing = Boolean(editId);

  const selectedYear = useAppStore((s) => s.selectedYear);
  const isPro = useAppStore((s) => s.isPro);
  const dataRevision = useAppStore((s) => s.dataRevision);

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftIcon, setDraftIcon] = useState<string | null>(null);
  const [draftPaletteId, setDraftPaletteId] = useState<string | null>(null);
  const [draftFrameId, setDraftFrameId] = useState<string | null>(null);
  const [draftTargetMinutes, setDraftTargetMinutes] = useState<number | null>(null);
  const [draftTargetDaysPerWeek, setDraftTargetDaysPerWeek] = useState<number | null>(null);
  const [limitHit, setLimitHit] = useState(false);

  const { data: inventoryData } = useQuery({
    queryKey: ['inventory-state', dataRevision],
    queryFn: getInventoryState,
  });

  const { data: dashboardData } = useQuery({
    queryKey: ['habits-limit-check', selectedYear, dataRevision],
    queryFn: () => getActiveHabitsDashboard(selectedYear),
  });

  const { data: existingDetail } = useQuery({
    queryKey: ['habit-edit-detail', editId],
    queryFn: () => (editId ? getHabitDetail(editId, selectedYear) : Promise.resolve(null)),
    enabled: isEditing,
  });

  const existing = existingDetail?.habit;
  const name = draftName ?? existing?.name ?? '';
  const icon = draftIcon ?? existing?.icon ?? 'code';
  const paletteId = draftPaletteId ?? existing?.colorPaletteId ?? 'emerald_core';
  const frameId = draftFrameId ?? existing?.cardFrameId ?? 'default';
  const targetMinutes = draftTargetMinutes ?? existing?.targetMinutesPerDay ?? 30;
  const targetDaysPerWeek = draftTargetDaysPerWeek ?? existing?.targetDaysPerWeek ?? 7;

  const setName = setDraftName;
  const setIcon = setDraftIcon;
  const setPaletteId = setDraftPaletteId;
  const setFrameId = setDraftFrameId;
  const setTargetMinutes = setDraftTargetMinutes;
  const setTargetDaysPerWeek = setDraftTargetDaysPerWeek;

  const ownedKeys = inventoryData?.ownedKeys ?? new Set<string>();
  const activeCount = dashboardData?.items.length ?? 0;
  const maxAllowed = dashboardData?.maxAllowedHabits ?? 3;
  const isBlockedByLimit = !isEditing && activeCount >= maxAllowed;

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }

    if (isEditing && editId) {
      await updateHabit(editId, {
        name: trimmed,
        icon,
        colorPaletteId: paletteId,
        cardFrameId: frameId,
        targetMinutesPerDay: targetMinutes,
        targetDaysPerWeek,
      });
      router.back();
      return;
    }

    const res = await createHabit({
      name: trimmed,
      icon,
      colorPaletteId: paletteId,
      cardFrameId: frameId,
      targetMinutesPerDay: targetMinutes,
      targetDaysPerWeek,
    });

    if (!res.ok) {
      setLimitHit(true);
      return;
    }
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {isEditing ? t('habits.editTitle') : t('habits.createCta')}
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.closeBtn}>
          <X size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      {isBlockedByLimit || limitHit ? (
        <View style={styles.limitCard}>
          <Crown size={28} color={colors.proGold} />
          <Text style={styles.limitTitle}>
            {t('habits.limitReachedTitle', {
              count: activeCount,
              max: Number.isFinite(maxAllowed) ? maxAllowed : 3,
            })}
          </Text>
          <Text style={styles.limitBody}>{t('habits.limitReachedBody')}</Text>

          <Pressable
            onPress={() => {
              router.replace('/(tabs)/shop');
            }}
            style={styles.secondaryBtn}
          >
            <Sparkles size={15} color={colors.coin} />
            <Text style={styles.secondaryBtnText}>{t('habits.rentSlotCta')}</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              router.replace('/paywall');
            }}
            style={styles.proBtn}
          >
            <Crown size={15} color={colors.textInverse} />
            <Text style={styles.proBtnText}>{t('habits.upgradeProCta')}</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.form}>
          <Text style={styles.label}>{t('habits.nameLabel')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('habits.namePlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoFocus={!isEditing}
            maxLength={36}
          />

          <Text style={styles.label}>{t('habits.iconLabel')}</Text>
          <View style={styles.gridWrap}>
            {HABIT_ICON_KEYS.map((key) => {
              const selected = icon === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setIcon(key)}
                  style={[styles.iconTile, selected && styles.selectedTile]}
                >
                  <HabitIcon
                    name={key}
                    size={18}
                    color={selected ? colors.accent : colors.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>{t('habits.paletteLabel')}</Text>
          <View style={styles.paletteList}>
            {PALETTE_CATALOG.map((p) => {
              const unlocked =
                p.tier === 'free' ||
                isItemUnlocked({
                  itemId: p.id,
                  itemType: 'palette',
                  proIncluded: true,
                  isPro,
                  ownedKeys,
                });
              const selected = paletteId === p.id;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    if (unlocked) {
                      setPaletteId(p.id);
                    } else {
                      router.push('/(tabs)/shop');
                    }
                  }}
                  style={[styles.paletteChip, selected && { borderColor: p.accent }]}
                >
                  <View style={styles.swatches}>
                    {p.levels.slice(1).map((hex) => (
                      <View
                        key={hex}
                        style={[styles.swatchCell, { backgroundColor: hex }]}
                      />
                    ))}
                  </View>
                  <Text style={styles.chipText}>{t(p.nameKey)}</Text>
                  {!unlocked ? <Lock size={12} color={colors.textMuted} /> : null}
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>{t('habits.frameLabel')}</Text>
          <View style={styles.chipRow}>
            {FRAME_CATALOG.map((frame) => {
              const unlocked =
                frame.tier === 'free' ||
                isItemUnlocked({
                  itemId: frame.id,
                  itemType: 'frame',
                  proIncluded: true,
                  isPro,
                  ownedKeys,
                });
              const selected = frameId === frame.id;
              return (
                <Pressable
                  key={frame.id}
                  onPress={() => {
                    if (unlocked) {
                      setFrameId(frame.id);
                    } else {
                      router.push('/(tabs)/shop');
                    }
                  }}
                  style={[
                    styles.optionChip,
                    selected && {
                      borderColor:
                        frame.id === 'default' ? colors.accent : frame.borderColor,
                    },
                  ]}
                >
                  <Text style={styles.chipText}>{t(frame.nameKey)}</Text>
                  {!unlocked ? <Lock size={12} color={colors.textMuted} /> : null}
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>{t('habits.dailyTargetLabel')}</Text>
          <View style={styles.chipRow}>
            {MINUTE_PRESETS.map((mins) => (
              <Pressable
                key={mins}
                onPress={() => setTargetMinutes(mins)}
                style={[styles.optionChip, targetMinutes === mins && styles.selectedTile]}
              >
                <Text
                  style={[
                    styles.chipText,
                    targetMinutes === mins && styles.selectedChipText,
                  ]}
                >
                  {t('common.minutesShort', { count: mins })}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{t('habits.weeklyTargetLabel')}</Text>
          <View style={styles.chipRow}>
            {WEEKLY_PRESETS.map((days) => (
              <Pressable
                key={days}
                onPress={() => setTargetDaysPerWeek(days)}
                style={[
                  styles.optionChip,
                  targetDaysPerWeek === days && styles.selectedTile,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    targetDaysPerWeek === days && styles.selectedChipText,
                  ]}
                >
                  {days === 7
                    ? t('common.daily')
                    : t('common.daysPerWeek', { count: days })}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => {
              void handleSave();
            }}
            disabled={!name.trim()}
            style={[styles.saveBtn, !name.trim() && styles.saveBtnDisabled]}
          >
            <Text style={styles.saveBtnText}>{t('common.save')}</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: spacing.xxs,
  },
  form: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
    ...typography.body,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedTile: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  paletteList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  paletteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swatches: {
    flexDirection: 'row',
    gap: 2,
  },
  swatchCell: {
    width: 9,
    height: 9,
    borderRadius: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  selectedChipText: {
    color: colors.accent,
    fontWeight: '700',
  },
  saveBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.4,
  },
  saveBtnText: {
    ...typography.h2,
    color: colors.textInverse,
  },
  limitCard: {
    margin: spacing.md,
    padding: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.proGold,
    alignItems: 'center',
    gap: spacing.sm,
  },
  limitTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  limitBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  secondaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.coin,
    marginTop: spacing.xs,
  },
  secondaryBtnText: {
    ...typography.bodyMedium,
    color: colors.coin,
    fontWeight: '700',
  },
  proBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.proGold,
  },
  proBtnText: {
    ...typography.bodyMedium,
    color: colors.textInverse,
    fontWeight: '700',
  },
});
