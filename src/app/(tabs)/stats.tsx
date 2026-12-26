import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  Award,
  Cloud,
  Crown,
  Download,
  Globe,
  LayoutGrid,
  Lock,
  RefreshCw,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BADGE_CATALOG } from '@/catalog/badges';
import {
  getStatsAndExportData,
  setUserLocale,
} from '@/db/repositories/economyRepo';
import { getCloudSyncStatus, runCloudSyncNow } from '@/db/repositories/syncRepo';
import { formatTotalDuration } from '@/engine/heatmap';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function StatsScreen() {
  const { t } = useTranslation();
  const dataRevision = useAppStore((s) => s.dataRevision);
  const locale = useAppStore((s) => s.locale);
  const [syncing, setSyncing] = useState(false);

  const { data } = useQuery({
    queryKey: ['stats-and-export', dataRevision],
    queryFn: getStatsAndExportData,
  });

  const { data: syncStatus } = useQuery({
    queryKey: ['cloud-sync-status', dataRevision],
    queryFn: getCloudSyncStatus,
  });

  const handleSyncNow = async () => {
    if (!isPro) {
      router.push('/paywall');
      return;
    }
    setSyncing(true);
    try {
      await runCloudSyncNow();
    } finally {
      setSyncing(false);
    }
  };

  const isPro = data?.isPro ?? false;
  const unlockedIds = data?.unlockedBadgeIds ?? new Set<string>();
  const hourly = data?.hourly;
  const weekly = data?.weekly;

  const handleExport = async (format: 'csv' | 'json') => {
    if (!isPro) {
      router.push('/paywall');
      return;
    }
    const content = format === 'csv' ? (data?.csv ?? '') : (data?.json ?? '');
    await Share.share({
      title: `uptoday-export.${format}`,
      message: content,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('stats.title')}</Text>
        <View style={styles.langSwitch}>
          <Globe size={14} color={colors.textMuted} />
          {(['en', 'tr'] as const).map((lng) => (
            <Pressable
              key={lng}
              onPress={() => {
                void setUserLocale(lng);
              }}
              style={[styles.langBtn, locale === lng && styles.langBtnActive]}
            >
              <Text
                style={[
                  styles.langText,
                  locale === lng && styles.langTextActive,
                ]}
              >
                {lng.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Top Metrics */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {formatTotalDuration(data?.totalMinutes ?? 0)}
            </Text>
            <Text style={styles.metricLabel}>{t('stats.totalFocus')}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={[styles.metricValue, { color: colors.streak }]}>
              {data?.bestStreak ?? 0}d
            </Text>
            <Text style={styles.metricLabel}>{t('stats.bestStreak')}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={[styles.metricValue, { color: colors.xp }]}>
              {data?.totalLogs ?? 0}
            </Text>
            <Text style={styles.metricLabel}>{t('stats.totalSessions')}</Text>
          </View>
        </View>

        {/* Weekly Report */}
        {weekly ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t('stats.weeklyReport')}</Text>
            <View style={styles.weeklyRow}>
              <Text style={styles.weeklyStat}>
                {formatTotalDuration(weekly.totalMinutes)}
              </Text>
              <Text style={styles.weeklyStat}>+{weekly.totalXp} XP</Text>
              <Text style={styles.weeklyStat}>
                +{weekly.totalCoins} {t('common.coins')}
              </Text>
              <Text style={styles.weeklyStat}>{weekly.activeDays}/7d</Text>
            </View>
          </View>
        ) : null}

        {/* Pro Hourly Productivity Heatmap */}
        <Pressable
          onPress={() => {
            if (!isPro) {
              router.push('/paywall');
            }
          }}
          style={styles.card}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('stats.hourlyHeatmap')}</Text>
            {!isPro ? (
              <View style={styles.proLockTag}>
                <Lock size={11} color={colors.proGold} />
                <Text style={styles.proLockText}>{t('common.pro')}</Text>
              </View>
            ) : hourly?.peakHour !== null && hourly?.peakHour !== undefined ? (
              <Text style={styles.peakText}>
                {t('stats.peakHour', { hour: String(hourly.peakHour).padStart(2, '0') })}
              </Text>
            ) : null}
          </View>

          <View style={[styles.hourlyGrid, !isPro && styles.blurredPreview]}>
            {(hourly?.buckets ?? []).map((b) => (
              <View key={b.hour} style={styles.hourBarCol}>
                <View
                  style={[
                    styles.hourBar,
                    {
                      height: Math.max(4, Math.round(b.ratio * 44)),
                      backgroundColor:
                        b.minutes > 0 ? colors.accent : colors.heatmapEmpty,
                    },
                  ]}
                />
                {b.hour % 6 === 0 ? (
                  <Text style={styles.hourTick}>{b.hour}</Text>
                ) : null}
              </View>
            ))}
          </View>
        </Pressable>

        {/* 15 MVP Achievements */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {t('stats.achievements', { unlocked: unlockedIds.size })}
          </Text>
          <View style={styles.badgeGrid}>
            {BADGE_CATALOG.map((badge) => {
              const isUnlocked = unlockedIds.has(badge.id);
              return (
                <View
                  key={badge.id}
                  style={[
                    styles.badgeTile,
                    isUnlocked && styles.badgeTileUnlocked,
                  ]}
                >
                  <Award
                    size={18}
                    color={isUnlocked ? colors.proGold : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.badgeTitle,
                      !isUnlocked && styles.badgeTitleLocked,
                    ]}
                    numberOfLines={1}
                  >
                    {t(badge.titleKey)}
                  </Text>
                  <Text style={styles.badgeDesc} numberOfLines={2}>
                    {t(badge.descriptionKey)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Export CSV / JSON (Pro) */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('stats.exportTitle')}</Text>
            {!isPro ? <Crown size={14} color={colors.proGold} /> : null}
          </View>
          <View style={styles.exportRow}>
            <Pressable
              onPress={() => {
                void handleExport('csv');
              }}
              style={styles.exportBtn}
            >
              <Download size={14} color={colors.textPrimary} />
              <Text style={styles.exportBtnText}>{t('stats.exportCsv')}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void handleExport('json');
              }}
              style={styles.exportBtn}
            >
              <Download size={14} color={colors.textPrimary} />
              <Text style={styles.exportBtnText}>{t('stats.exportJson')}</Text>
            </Pressable>
          </View>
        </View>

        {/* Widgets & Cloud Sync Pro Previews */}
        <Pressable
          onPress={() => {
            if (!isPro) {
              router.push('/paywall');
            }
          }}
          style={styles.card}
        >
          <View style={styles.previewRow}>
            <LayoutGrid size={18} color={isPro ? colors.accent : colors.proGold} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>{t('stats.widgetPreviewTitle')}</Text>
              <Text style={styles.previewSub}>{t('stats.widgetPreviewBody')}</Text>
            </View>
            {!isPro ? <Lock size={15} color={colors.textMuted} /> : null}
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            void handleSyncNow();
          }}
          style={styles.card}
        >
          <View style={styles.previewRow}>
            <Cloud size={18} color={isPro ? colors.xp : colors.proGold} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>{t('stats.cloudSyncTitle')}</Text>
              <Text style={styles.previewSub}>
                {isPro
                  ? `${t('stats.syncPending', { count: syncStatus?.pendingCount ?? 0 })} · ${
                      syncStatus?.lastSyncedAt
                        ? t('stats.lastSynced', {
                            time: syncStatus.lastSyncedAt.slice(11, 16),
                          })
                        : t('stats.neverSynced')
                    }`
                  : t('stats.cloudSyncBody')}
              </Text>
            </View>
            {isPro ? (
              <View style={styles.syncPill}>
                <RefreshCw size={12} color={colors.textInverse} />
                <Text style={styles.syncPillText}>
                  {syncing ? '...' : t('stats.syncNow')}
                </Text>
              </View>
            ) : (
              <Lock size={15} color={colors.textMuted} />
            )}
          </View>
        </Pressable>
      </ScrollView>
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
  langSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  langBtnActive: {
    backgroundColor: colors.accent,
  },
  langText: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  langTextActive: {
    color: colors.textInverse,
    fontWeight: '700',
  },
  content: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.xxl * 2,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    ...typography.h1,
    color: colors.accent,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  weeklyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weeklyStat: {
    ...typography.monoStat,
    color: colors.textSecondary,
  },
  proLockTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.coinMuted,
  },
  proLockText: {
    ...typography.micro,
    color: colors.proGold,
  },
  peakText: {
    ...typography.monoStat,
    color: colors.accent,
    fontSize: 12,
  },
  hourlyGrid: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 64,
    paddingTop: 4,
  },
  blurredPreview: {
    opacity: 0.35,
  },
  hourBarCol: {
    alignItems: 'center',
    flex: 1,
    gap: 3,
  },
  hourBar: {
    width: 6,
    borderRadius: 3,
  },
  hourTick: {
    ...typography.micro,
    fontSize: 8,
    color: colors.textMuted,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  badgeTile: {
    width: '48%',
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  badgeTileUnlocked: {
    borderColor: colors.proGold,
    backgroundColor: colors.coinMuted,
  },
  badgeTitle: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  badgeTitleLocked: {
    color: colors.textMuted,
  },
  badgeDesc: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  exportRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  exportBtnText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  previewSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.xp,
  },
  syncPillText: {
    ...typography.micro,
    color: colors.textInverse,
    fontWeight: '700',
  },
});
