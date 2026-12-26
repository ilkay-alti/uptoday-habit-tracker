import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Check, Crown, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  purchaseProSubscription,
  restoreProSubscription,
} from '@/db/repositories/economyRepo';
import { monetizationService, type ProPlanId } from '@/services/monetization';
import { useAppStore } from '@/store/useAppStore';
import { colors, radii, spacing, typography } from '@/theme/tokens';

const FEATURE_KEYS = [
  'paywall.features.habits',
  'paywall.features.themes',
  'paywall.features.analytics',
  'paywall.features.boosts',
  'paywall.features.widgets',
] as const;

export default function ProPaywallModal() {
  const { t } = useTranslation();
  const isPro = useAppStore((s) => s.isPro);
  const [selectedPlan, setSelectedPlan] = useState<ProPlanId>('pro_annual');
  const [busy, setBusy] = useState(false);

  const { data: offerings = [] } = useQuery({
    queryKey: ['pro-offerings'],
    queryFn: () => monetizationService.getOfferings(),
  });

  const handlePurchase = async () => {
    setBusy(true);
    try {
      await purchaseProSubscription(selectedPlan);
      router.back();
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    setBusy(true);
    try {
      await restoreProSubscription();
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.crownPill}>
          <Crown size={15} color={colors.proGold} />
          <Text style={styles.crownLabel}>UPTODAY PRO</Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <X size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{t('paywall.title')}</Text>
        <Text style={styles.subtitle}>{t('paywall.subtitle')}</Text>

        <View style={styles.featureList}>
          {FEATURE_KEYS.map((key) => (
            <View key={key} style={styles.featureRow}>
              <View style={styles.checkWrap}>
                <Check size={14} color={colors.accent} strokeWidth={3} />
              </View>
              <Text style={styles.featureText}>{t(key)}</Text>
            </View>
          ))}
        </View>

        {isPro ? (
          <View style={styles.activeBanner}>
            <Crown size={20} color={colors.proGold} />
            <Text style={styles.activeText}>{t('paywall.activeStatus')}</Text>
          </View>
        ) : (
          <>
            <View style={styles.plansStack}>
              {offerings.map((plan) => {
                const active = selectedPlan === plan.id;
                return (
                  <Pressable
                    key={plan.id}
                    onPress={() => setSelectedPlan(plan.id)}
                    style={[styles.planCard, active && styles.planCardActive]}
                  >
                    <View>
                      <Text style={styles.planTitle}>
                        {t(`paywall.${plan.period}`)}
                      </Text>
                      {plan.savingsBadge ? (
                        <Text style={styles.savingsText}>{plan.savingsBadge}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.planPrice}>{plan.priceDisplay}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              disabled={busy}
              onPress={() => {
                void handlePurchase();
              }}
              style={styles.ctaBtn}
            >
              <Text style={styles.ctaText}>{t('paywall.cta')}</Text>
            </Pressable>

            <Pressable
              disabled={busy}
              onPress={() => {
                void handleRestore();
              }}
              style={styles.restoreBtn}
            >
              <Text style={styles.restoreText}>{t('paywall.restore')}</Text>
            </Pressable>
          </>
        )}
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
  },
  crownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.proGold,
  },
  crownLabel: {
    ...typography.micro,
    color: colors.proGold,
    fontWeight: '700',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  featureList: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  plansStack: {
    gap: spacing.xs,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  planCardActive: {
    borderColor: colors.proGold,
    backgroundColor: colors.coinMuted,
  },
  planTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  savingsText: {
    ...typography.micro,
    color: colors.accent,
    marginTop: 2,
  },
  planPrice: {
    ...typography.h1,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  ctaBtn: {
    backgroundColor: colors.proGold,
    borderRadius: radii.md,
    paddingVertical: 15,
    alignItems: 'center',
  },
  ctaText: {
    ...typography.h2,
    color: colors.textInverse,
  },
  restoreBtn: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  restoreText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.proGold,
  },
  activeText: {
    ...typography.h2,
    color: colors.proGold,
  },
});
