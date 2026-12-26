import { Coins, Sparkles } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useAppStore, type RewardToastItem } from '@/store/useAppStore';
import { colors, radii, spacing, typography } from '@/theme/tokens';

function SingleToast({ item }: { item: RewardToastItem }) {
  const { t } = useTranslation();
  const dismissToast = useAppStore((s) => s.dismissToast);

  useEffect(() => {
    const timer = setTimeout(() => dismissToast(item.id), 2400);
    return () => clearTimeout(timer);
  }, [item.id, dismissToast]);

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(14)}
      exiting={FadeOutUp.duration(220)}
      style={[styles.toast, item.wasCritical && styles.toastCritical]}
    >
      {item.wasCritical ? (
        <View style={styles.critHeader}>
          <Sparkles size={13} color={colors.critical} />
          <Text style={styles.critTitle}>{t('gamification.criticalFocus')}</Text>
        </View>
      ) : null}

      <View style={styles.row}>
        <Text style={styles.xpText}>+{item.xp} {t('common.xp')}</Text>
        <Text style={styles.sep}>·</Text>
        <View style={styles.coinWrap}>
          <Coins size={13} color={colors.coin} />
          <Text style={styles.coinText}>+{item.coins}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

export function XpToastOverlay() {
  const toasts = useAppStore((s) => s.toasts);
  if (toasts.length === 0) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.host}>
      {toasts.map((toast) => (
        <SingleToast key={toast.id} item={toast} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 58,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    gap: 6,
    zIndex: 999,
  },
  toast: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  toastCritical: {
    borderColor: colors.critical,
    backgroundColor: colors.surface,
    shadowColor: colors.critical,
  },
  critHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  critTitle: {
    ...typography.micro,
    color: colors.critical,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  xpText: {
    ...typography.monoStat,
    color: colors.xp,
  },
  sep: {
    color: colors.textMuted,
  },
  coinWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  coinText: {
    ...typography.monoStat,
    color: colors.coin,
  },
});
