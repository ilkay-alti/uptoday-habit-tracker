import { router } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Lock,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HairlineSwitch } from '@/components/ui/HairlineSwitch';
import { MonoText } from '@/components/ui/MonoText';
import { TactileCard } from '@/components/ui/TactileCard';
import { loadDemoData } from '@/data/demoSeed';
import { ProgressRepo } from '@/data/repositories/ProgressRepo';
import { useI18n } from '@/i18n';
import {
  exportCsvLogs,
  exportJsonBackup,
  importJsonBackup,
} from '@/services/backup';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
} from '@/services/notifications';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { APP_THEMES, getThemePalette } from '@/theme/themes';
import { radii, spacing, typography, type CellShape, type ThemeId } from '@/theme/tokens';

const THEME_LIST: { id: ThemeId; shopId: string | null; label: string }[] = [
  { id: 'obsidian_telemetry', shopId: null, label: 'Obsidian Telemetry' },
  { id: 'phosphor_amber', shopId: 'theme_phosphor_amber', label: 'Phosphor Amber' },
  { id: 'nordic_ice', shopId: 'theme_nordic_ice', label: 'Nordic Ice' },
  { id: 'monochrome_terminal', shopId: 'theme_monochrome_terminal', label: 'Monochrome Terminal' },
];

const SHAPE_LIST: { id: CellShape; shopId: string | null; labelKey: string }[] = [
  { id: 'squircle', shopId: null, labelKey: 'settings.shapeSquircle' },
  { id: 'dot', shopId: 'shape_dot', labelKey: 'settings.shapeDot' },
  { id: 'capsule', shopId: 'shape_capsule', labelKey: 'settings.shapeCapsule' },
];

export default function SettingsScreen() {
  const { t } = useI18n();
  const theme = useSettingsStore((s) => s.theme);
  const cellShape = useSettingsStore((s) => s.cellShape);
  const language = useSettingsStore((s) => s.language);
  const weekStartsOn = useSettingsStore((s) => s.weekStartsOn);
  const partialCounts = useSettingsStore((s) => s.partialCountsForStreak);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setCellShape = useSettingsStore((s) => s.setCellShape);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const setWeekStartsOn = useSettingsStore((s) => s.setWeekStartsOn);
  const setPartialCounts = useSettingsStore((s) => s.setPartialCountsForStreak);
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled);

  const unlockedItems = useGamificationStore((s) => s.unlockedItems);
  const archivedHabits = useHabitStore((s) => s.archivedHabits);
  const archiveHabit = useHabitStore((s) => s.archiveHabit);
  const deleteHabit = useHabitStore((s) => s.deleteHabit);
  const isPro = useMonetizationStore((s) => s.isPro);
  const toggleDevPro = useMonetizationStore((s) => s.toggleDevPro);

  const palette = getThemePalette(theme);

  const [notifEnabled, setNotifEnabled] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [shapeModalOpen, setShapeModalOpen] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [demoNotice, setDemoNotice] = useState(false);

  useEffect(() => {
    void getNotificationPermissionStatus().then(setNotifEnabled);
  }, []);

  const currentThemeLabel =
    THEME_LIST.find((x) => x.id === theme)?.label ?? 'Obsidian Telemetry';
  const currentShapeLabel = t(
    SHAPE_LIST.find((x) => x.id === cellShape)?.labelKey ?? 'settings.shapeSquircle'
  );

  const handleLoadDemo = async () => {
    await loadDemoData();
    const [progress, badges] = await Promise.all([
      ProgressRepo.get(),
      ProgressRepo.listBadges(),
    ]);
    useGamificationStore.getState().hydrate(progress, badges);
    await useHabitStore.getState().reloadAll();
    setDemoNotice(true);
    setTimeout(() => setDemoNotice(false), 2000);
  };

  const handleExportJson = async () => {
    if (!isPro) {
      router.push('/modals/paywall');
      return;
    }
    try {
      await exportJsonBackup();
    } catch {
      Alert.alert(t('settings.exportError'));
    }
  };

  const handleExportCsv = async () => {
    if (!isPro) {
      router.push('/modals/paywall');
      return;
    }
    try {
      await exportCsvLogs();
    } catch {
      Alert.alert(t('settings.exportError'));
    }
  };

  const handleImport = async () => {
    try {
      const res = await importJsonBackup();
      if (!res.restored) return;
      const [progress, badges] = await Promise.all([
        ProgressRepo.get(),
        ProgressRepo.listBadges(),
      ]);
      useSettingsStore.getState().hydrate(progress);
      useGamificationStore.getState().hydrate(progress, badges);
      await useHabitStore.getState().reloadAll();
      Alert.alert(t('settings.importSuccess'));
    } catch {
      Alert.alert(t('settings.importError'));
    }
  };

  const handleNotifPress = async () => {
    const granted = await requestNotificationPermission();
    setNotifEnabled(granted);
  };

  const divider = { borderBottomColor: palette.borderSubtle, borderBottomWidth: 1 };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.canvas }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={[
            styles.backBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <ChevronLeft size={18} color={palette.textPrimary} />
        </Pressable>
        <Text style={[typography.title, { color: palette.textPrimary }]}>
          {t('settings.title')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* APPEARANCE */}
        <MonoText variant="label" style={[styles.section, { color: palette.textSecondary }]}>
          {t('settings.sectionAppearance')}
        </MonoText>
        <TactileCard padded={false}>
          <Pressable onPress={() => setThemeModalOpen(true)} style={[styles.row, divider]}>
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.ledTheme')}
            </Text>
            <View style={styles.rowRight}>
              <MonoText variant="small" style={{ color: palette.accent }}>
                {currentThemeLabel}
              </MonoText>
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>

          <Pressable onPress={() => setShapeModalOpen(true)} style={[styles.row, divider]}>
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.matrixShape')}
            </Text>
            <View style={styles.rowRight}>
              <MonoText variant="small" style={{ color: palette.textSecondary }}>
                {currentShapeLabel}
              </MonoText>
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              void setLanguage(language === 'tr' ? 'en' : 'tr');
            }}
            style={styles.row}
          >
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.language')}
            </Text>
            <View style={styles.rowRight}>
              <MonoText variant="small" style={{ color: palette.textSecondary }}>
                <Text style={{ color: language === 'en' ? palette.accent : palette.textSecondary }}>
                  EN
                </Text>
                {' / '}
                <Text style={{ color: language === 'tr' ? palette.accent : palette.textSecondary }}>
                  TR
                </Text>
              </MonoText>
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>
        </TactileCard>

        {/* BEHAVIOR */}
        <MonoText variant="label" style={[styles.section, { color: palette.textSecondary }]}>
          {t('settings.sectionBehavior')}
        </MonoText>
        <TactileCard padded={false}>
          <Pressable
            onPress={() => {
              void setWeekStartsOn(weekStartsOn === 1 ? 0 : 1);
            }}
            style={[styles.row, divider]}
          >
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.weekStart')}
            </Text>
            <View style={styles.rowRight}>
              <MonoText variant="small" style={{ color: palette.textSecondary }}>
                {weekStartsOn === 1 ? t('settings.monday') : t('settings.sunday')}
              </MonoText>
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>

          <View style={[styles.row, divider]}>
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.partialStreak')}
            </Text>
            <HairlineSwitch
              value={partialCounts}
              onValueChange={(v) => {
                void setPartialCounts(v);
              }}
            />
          </View>

          <View style={[styles.row, divider]}>
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.haptics')}
            </Text>
            <HairlineSwitch
              value={hapticsEnabled}
              onValueChange={(v) => {
                void setHapticsEnabled(v);
              }}
            />
          </View>

          <Pressable
            onPress={() => {
              void handleNotifPress();
            }}
            style={styles.row}
          >
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.notifications')}
            </Text>
            <View style={styles.rowRight}>
              <MonoText
                variant="small"
                style={{ color: notifEnabled ? palette.accent : palette.textSecondary }}
              >
                {notifEnabled ? t('common.enabled') : t('common.disabled')}
              </MonoText>
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>
        </TactileCard>

        {/* DATA & PRIVACY */}
        <MonoText variant="label" style={[styles.section, { color: palette.textSecondary }]}>
          {t('settings.sectionData')}
        </MonoText>
        <TactileCard padded={false}>
          <View style={[styles.row, divider]}>
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.offlineMode')}
            </Text>
            <MonoText variant="small" style={{ color: palette.accent }}>
              {t('common.active')}
            </MonoText>
          </View>

          <Pressable
            onPress={() => {
              void handleExportJson();
            }}
            style={[styles.row, divider]}
          >
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.exportJson')}
            </Text>
            <View style={styles.rowRight}>
              {!isPro ? <Lock size={13} color={palette.amber} /> : null}
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleExportCsv();
            }}
            style={[styles.row, divider]}
          >
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.exportCsv')}
            </Text>
            <View style={styles.rowRight}>
              {!isPro ? <Lock size={13} color={palette.amber} /> : null}
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleImport();
            }}
            style={[styles.row, divider]}
          >
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.importBackup')}
            </Text>
            <ChevronRight size={14} color={palette.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() => setArchiveModalOpen(true)}
            style={[styles.row, divider]}
          >
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.archivedHabits')}
            </Text>
            <View style={styles.rowRight}>
              <MonoText variant="small" style={{ color: palette.textSecondary }}>
                {archivedHabits.length}
              </MonoText>
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>

          <Pressable onPress={() => router.push('/modals/paywall')} style={styles.row}>
            <Text style={[typography.body, { color: palette.textPrimary }]}>
              {t('settings.managePro')}
            </Text>
            <View style={styles.rowRight}>
              <MonoText
                variant="small"
                style={{ color: isPro ? palette.accent : palette.textSecondary }}
              >
                {isPro ? t('settings.proLifetime') : t('settings.proFree')}
              </MonoText>
              <ChevronRight size={14} color={palette.textSecondary} />
            </View>
          </Pressable>
        </TactileCard>

        {/* DEVELOPER QA */}
        <MonoText variant="label" style={[styles.section, { color: palette.textSecondary }]}>
          {t('settings.sectionDev')}
        </MonoText>
        <TactileCard padded={false}>
          <Pressable
            onPress={() => {
              void handleLoadDemo();
            }}
            style={[styles.row, divider]}
          >
            <View style={styles.rowLeft}>
              <Database size={15} color={palette.cyan} />
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {demoNotice ? t('settings.demoLoaded') : t('settings.devLoadDemo')}
              </Text>
            </View>
            <MonoText variant="small" style={{ color: demoNotice ? palette.accent : palette.textSecondary }}>
              {demoNotice ? 'OK' : 'SQLITE'}
            </MonoText>
          </Pressable>

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Sparkles size={15} color={palette.amber} />
              <Text style={[typography.body, { color: palette.textPrimary }]}>
                {t('settings.devTogglePro')}
              </Text>
            </View>
            <HairlineSwitch
              value={isPro}
              activeColor={palette.amber}
              onValueChange={() => {
                void toggleDevPro();
              }}
            />
          </View>
        </TactileCard>
      </ScrollView>

      {/* Theme Picker Modal */}
      <Modal
        visible={themeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setThemeModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setThemeModalOpen(false)}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.heading, { color: palette.textPrimary }]}>
                {t('settings.ledTheme')}
              </Text>
              <Pressable onPress={() => setThemeModalOpen(false)} hitSlop={8}>
                <X size={18} color={palette.textSecondary} />
              </Pressable>
            </View>
            {THEME_LIST.map((item) => {
              const unlocked = !item.shopId || unlockedItems.includes(item.shopId) || isPro;
              const selected = theme === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setThemeModalOpen(false);
                    if (unlocked) {
                      void setTheme(item.id);
                    } else {
                      router.push('/(tabs)/vault');
                    }
                  }}
                  style={[
                    styles.pickerRow,
                    {
                      backgroundColor: selected ? palette.active : palette.recessed,
                      borderColor: selected ? palette.accent : palette.borderSubtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.themeDot,
                      { backgroundColor: APP_THEMES[item.id].accent },
                    ]}
                  />
                  <Text style={[typography.body, { color: palette.textPrimary, flex: 1 }]}>
                    {item.label}
                  </Text>
                  {!unlocked ? <Lock size={14} color={palette.textSecondary} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Shape Picker Modal */}
      <Modal
        visible={shapeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setShapeModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setShapeModalOpen(false)}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.heading, { color: palette.textPrimary }]}>
                {t('settings.matrixShape')}
              </Text>
              <Pressable onPress={() => setShapeModalOpen(false)} hitSlop={8}>
                <X size={18} color={palette.textSecondary} />
              </Pressable>
            </View>
            {SHAPE_LIST.map((item) => {
              const unlocked = !item.shopId || unlockedItems.includes(item.shopId) || isPro;
              const selected = cellShape === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setShapeModalOpen(false);
                    if (unlocked) {
                      void setCellShape(item.id);
                    } else {
                      router.push('/(tabs)/vault');
                    }
                  }}
                  style={[
                    styles.pickerRow,
                    {
                      backgroundColor: selected ? palette.active : palette.recessed,
                      borderColor: selected ? palette.accent : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[typography.body, { color: palette.textPrimary, flex: 1 }]}>
                    {t(item.labelKey)}
                  </Text>
                  {!unlocked ? <Lock size={14} color={palette.textSecondary} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Archived Habits Modal */}
      <Modal
        visible={archiveModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setArchiveModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setArchiveModalOpen(false)}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.heading, { color: palette.textPrimary }]}>
                {t('settings.archivedHabits')} ({archivedHabits.length})
              </Text>
              <Pressable onPress={() => setArchiveModalOpen(false)} hitSlop={8}>
                <X size={18} color={palette.textSecondary} />
              </Pressable>
            </View>

            {archivedHabits.length === 0 ? (
              <Text style={[typography.bodySmall, { color: palette.textSecondary }]}>
                {t('common.none')}
              </Text>
            ) : (
              archivedHabits.map((h) => (
                <View
                  key={h.id}
                  style={[
                    styles.pickerRow,
                    { backgroundColor: palette.recessed, borderColor: palette.borderSubtle },
                  ]}
                >
                  <Text style={[typography.body, { color: palette.textPrimary, flex: 1 }]} numberOfLines={1}>
                    {h.title}
                  </Text>
                  <Pressable
                    onPress={() => {
                      void archiveHabit(h.id, false);
                    }}
                    hitSlop={6}
                  >
                    <RotateCcw size={16} color={palette.accent} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      void deleteHabit(h.id);
                    }}
                    hitSlop={6}
                  >
                    <Trash2 size={16} color={palette.coral} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.well,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  section: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    paddingHorizontal: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: 9,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  themeDot: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
});
