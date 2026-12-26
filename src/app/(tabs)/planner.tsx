import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  Check,
  Clock,
  Flame,
  Play,
  Plus,
  Trash2,
  X,
  Zap,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabitIcon } from '@/components/ui/HabitIcon';
import { getActiveHabitsDashboard } from '@/db/repositories/habitsRepo';
import {
  createDailyTask,
  deleteDailyTask,
  listTasksForDate,
  toggleDailyTaskCompletion,
} from '@/db/repositories/tasksRepo';
import type { DailyTask, Habit } from '@/db/schema';
import { toLocalDateKey } from '@/engine/dates';
import { getDailyComboMultiplier } from '@/engine/gamification';
import { useAppStore } from '@/store/useAppStore';
import {
  colors,
  heatmapPalettes,
  radii,
  spacing,
  typography,
  type HeatmapPaletteId,
} from '@/theme/tokens';

const DURATION_PRESETS = [15, 25, 45, 60] as const;
const PRIORITIES = ['low', 'medium', 'high'] as const;

export default function DailyPlannerScreen() {
  const { t } = useTranslation();
  const todayKey = toLocalDateKey();
  const dataRevision = useAppStore((s) => s.dataRevision);
  const selectedYear = useAppStore((s) => s.selectedYear);

  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(25);
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);

  const { data: tasks = [] } = useQuery({
    queryKey: ['daily-tasks', todayKey, dataRevision],
    queryFn: () => listTasksForDate(todayKey),
  });

  const { data: habitsDash } = useQuery({
    queryKey: ['planner-habits', selectedYear, dataRevision],
    queryFn: () => getActiveHabitsDashboard(selectedYear, todayKey),
  });

  const habitsList: Habit[] = (habitsDash?.items ?? []).map((i) => i.habit);
  const habitById = new Map(habitsList.map((h) => [h.id, h]));

  const completedCount = tasks.filter((item) => item.isCompleted).length;
  const comboMultiplier = getDailyComboMultiplier(completedCount);

  const resetComposer = () => {
    setTitle('');
    setStartTime('');
    setEndTime('');
    setEstimatedMinutes(25);
    setPriority('medium');
    setSelectedHabitId(null);
    setComposerOpen(false);
  };

  const handleCreateTask = async () => {
    if (!title.trim()) {
      return;
    }
    await createDailyTask({
      title: title.trim(),
      dateKey: todayKey,
      habitId: selectedHabitId,
      startTime: startTime.trim() || null,
      endTime: endTime.trim() || null,
      estimatedMinutes,
      priority,
    });
    resetComposer();
  };

  const getPriorityColor = (p: DailyTask['priority']) => {
    if (p === 'high') {
      return colors.danger;
    }
    if (p === 'medium') {
      return colors.coin;
    }
    return colors.textMuted;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{t('planner.title')}</Text>
          <Text style={styles.dateSub}>
            {todayKey} · {t('planner.completedCount', { done: completedCount, total: tasks.length })}
          </Text>
        </View>
        <Pressable onPress={() => setComposerOpen(true)} style={styles.addBtn}>
          <Plus size={18} color={colors.textInverse} strokeWidth={2.5} />
          <Text style={styles.addBtnText}>{t('planner.addTask')}</Text>
        </Pressable>
      </View>

      {/* Daily Combo Banner */}
      <View
        style={[
          styles.comboBar,
          comboMultiplier > 1 && styles.comboBarActive,
        ]}
      >
        <Zap
          size={15}
          color={comboMultiplier > 1 ? colors.xp : colors.textMuted}
        />
        <Text
          style={[
            styles.comboText,
            comboMultiplier > 1 && styles.comboTextActive,
          ]}
        >
          {comboMultiplier > 1
            ? t('planner.comboActive', { multiplier: comboMultiplier })
            : t('planner.comboHint')}
        </Text>
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const linkedHabit = item.habitId ? habitById.get(item.habitId) : undefined;
          const linkedPalette = linkedHabit
            ? (heatmapPalettes[linkedHabit.colorPaletteId as HeatmapPaletteId] ??
              heatmapPalettes.emerald_core)
            : null;

          return (
            <View
              style={[
                styles.taskCard,
                item.isCompleted && styles.taskCardCompleted,
              ]}
            >
              <View
                style={[
                  styles.priorityStripe,
                  { backgroundColor: getPriorityColor(item.priority) },
                ]}
              />

              <Pressable
                onPress={() => {
                  void toggleDailyTaskCompletion(item.id);
                }}
                style={[
                  styles.checkbox,
                  item.isCompleted && styles.checkboxDone,
                ]}
              >
                {item.isCompleted ? (
                  <Check size={14} color={colors.textInverse} strokeWidth={3} />
                ) : null}
              </Pressable>

              <View style={styles.taskBody}>
                <Text
                  style={[
                    styles.taskTitle,
                    item.isCompleted && styles.taskTitleDone,
                  ]}
                  numberOfLines={2}
                >
                  {item.title}
                </Text>

                <View style={styles.metaRow}>
                  {item.startTime ? (
                    <View style={styles.metaChip}>
                      <Clock size={11} color={colors.textMuted} />
                      <Text style={styles.metaText}>
                        {item.startTime}
                        {item.endTime ? `–${item.endTime}` : ''}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.metaChip}>
                    <Text style={styles.metaText}>
                      {t('common.minutesShort', { count: item.estimatedMinutes })}
                    </Text>
                  </View>

                  {linkedHabit && linkedPalette ? (
                    <View
                      style={[
                        styles.habitLinkChip,
                        { borderColor: linkedPalette.accent },
                      ]}
                    >
                      <HabitIcon
                        name={linkedHabit.icon}
                        size={11}
                        color={linkedPalette.accent}
                      />
                      <Text
                        style={[
                          styles.habitLinkText,
                          { color: linkedPalette.accent },
                        ]}
                        numberOfLines={1}
                      >
                        {linkedHabit.name}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={styles.rowActions}>
                {linkedHabit && !item.isCompleted ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/focus/[habitId]',
                        params: { habitId: linkedHabit.id, taskId: item.id },
                      })
                    }
                    style={styles.iconBtn}
                  >
                    <Play size={13} color={colors.accent} fill={colors.accent} />
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => {
                    void deleteDailyTask(item.id);
                  }}
                  style={styles.iconBtn}
                >
                  <Trash2 size={14} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Flame size={26} color={colors.xp} />
            <Text style={styles.emptyTitle}>{t('planner.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('planner.emptySubtitle')}</Text>
          </View>
        }
      />

      {/* Task Composer Modal */}
      <Modal
        visible={composerOpen}
        animationType="slide"
        transparent
        onRequestClose={resetComposer}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('planner.addTask')}</Text>
              <Pressable onPress={resetComposer} hitSlop={8}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t('planner.taskTitlePlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoFocus
              />

              <Text style={styles.label}>{t('planner.timeBlockLabel')}</Text>
              <View style={styles.timeRow}>
                <TextInput
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder={t('planner.startTimePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.timeInput]}
                  maxLength={5}
                />
                <Text style={styles.timeDash}>–</Text>
                <TextInput
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder={t('planner.endTimePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.timeInput]}
                  maxLength={5}
                />
              </View>

              <Text style={styles.label}>{t('planner.estimatedMinutesLabel')}</Text>
              <View style={styles.chipRow}>
                {DURATION_PRESETS.map((mins) => (
                  <Pressable
                    key={mins}
                    onPress={() => setEstimatedMinutes(mins)}
                    style={[
                      styles.chip,
                      estimatedMinutes === mins && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        estimatedMinutes === mins && styles.chipTextActive,
                      ]}
                    >
                      {t('common.minutesShort', { count: mins })}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>{t('planner.priorityLabel')}</Text>
              <View style={styles.chipRow}>
                {PRIORITIES.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[styles.chip, priority === p && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        priority === p && styles.chipTextActive,
                      ]}
                    >
                      {t(`planner.priorities.${p}`)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>{t('planner.linkHabit')}</Text>
              <View style={styles.chipRow}>
                <Pressable
                  onPress={() => setSelectedHabitId(null)}
                  style={[
                    styles.chip,
                    selectedHabitId === null && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedHabitId === null && styles.chipTextActive,
                    ]}
                  >
                    {t('planner.noHabitLink')}
                  </Text>
                </Pressable>
                {habitsList.map((h) => {
                  const selected = selectedHabitId === h.id;
                  return (
                    <Pressable
                      key={h.id}
                      onPress={() => setSelectedHabitId(h.id)}
                      style={[styles.chip, selected && styles.chipActive]}
                    >
                      <HabitIcon
                        name={h.icon}
                        size={13}
                        color={selected ? colors.accent : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextActive,
                        ]}
                      >
                        {h.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                onPress={() => {
                  void handleCreateTask();
                }}
                disabled={!title.trim()}
                style={[styles.saveBtn, !title.trim() && styles.saveBtnDisabled]}
              >
                <Text style={styles.saveBtnText}>{t('common.save')}</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  dateSub: {
    ...typography.monoStat,
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  addBtnText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: '700',
  },
  comboBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  comboBarActive: {
    backgroundColor: colors.xpMuted,
    borderColor: colors.xp,
  },
  comboText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  comboTextActive: {
    color: colors.xp,
    fontWeight: '700',
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.xs,
    paddingBottom: spacing.xxl * 2,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  taskCardCompleted: {
    opacity: 0.62,
  },
  priorityStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: radii.xs,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  checkboxDone: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  taskBody: {
    flex: 1,
    gap: 6,
  },
  taskTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.xs,
    backgroundColor: colors.surfaceElevated,
  },
  metaText: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  habitLinkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    backgroundColor: colors.bg,
  },
  habitLinkText: {
    ...typography.micro,
    maxWidth: 120,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    padding: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceElevated,
  },
  emptyCard: {
    marginTop: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  emptySub: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1,
    borderColor: colors.borderStrong,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  modalBody: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
    ...typography.body,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  timeInput: {
    flex: 1,
  },
  timeDash: {
    color: colors.textMuted,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.accent,
    fontWeight: '700',
  },
  saveBtn: {
    marginTop: spacing.md,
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
});
