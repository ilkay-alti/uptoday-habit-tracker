import { router } from 'expo-router';
import { Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MonoText } from '@/components/ui/MonoText';
import { useI18n } from '@/i18n';
import type { SubscriptionPlan } from '@/services/monetization';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, hexToRgba, radii, spacing, typography } from '@/theme/tokens';

const BENEFITS = [
  'paywall.benefit1',
  'paywall.benefit2',
  'paywall.benefit3',
  'paywall.benefit4',
  'paywall.benefit5',
] as const;

export default function PaywallModal() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const purchasePlan = useMonetizationStore((s) => s.purchasePlan);
  const restorePurchases = useMonetizationStore((s) => s.restorePurchases);

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('lifetime');
  const [busy, setBusy] = useState(false);

  const ctaLabel =
    selectedPlan === 'monthly'
      ? t('paywall.ctaMonthly')
      : selectedPlan === 'yearly'
        ? t('paywall.ctaYearly')
        : t('paywall.ctaLifetime');

  const handlePurchase = async () => {
    setBusy(true);
    try {
      const ok = await purchasePlan(selectedPlan);
      if (ok) {
        Alert.alert(t('paywall.badge'), t('paywall.unlockedMsg'), [
          { text: t('common.done'), onPress: () => router.back() },
        ]);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    const ok = await restorePurchases();
    Alert.alert(t('paywall.restore'), ok ? t('paywall.unlockedMsg') : t('common.none'));
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Math.max(20, insets.top),
            paddingBottom: Math.max(24, insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {/* Top badge & close */}
          <View style={styles.topRow}>
            <View
              style={[
                styles.proBadge,
                {
                  backgroundColor: hexToRgba(palette.accent, 0.1),
                  borderColor: palette.accent,
                },
              ]}
            >
              <MonoText variant="label" style={{ color: palette.accent }}>
                {t('paywall.badge')}
              </MonoText>
            </View>

            <Pressable
              onPress={() => router.back()}
              style={[
                styles.closeBtn,
                { backgroundColor: palette.recessed, borderColor: palette.border },
              ]}
              hitSlop={8}
            >
              <X size={16} color={palette.textSecondary} />
            </Pressable>
          </View>

          <Text style={[styles.headline, { color: palette.textPrimary }]}>
            {t('paywall.headline')}
          </Text>
          <Text style={[typography.body, { color: palette.textSecondary }]}>
            {t('paywall.subtitle')}
          </Text>

          {/* Benefits recessed well */}
          <View
            style={[
              styles.benefitsWell,
              { backgroundColor: palette.recessed, borderColor: palette.borderSubtle },
            ]}
          >
            {BENEFITS.map((key) => (
              <View key={key} style={styles.benefitRow}>
                <Check size={14} color={palette.accent} strokeWidth={2.8} />
                <Text style={[typography.bodySmall, { color: palette.textPrimary, flex: 1 }]}>
                  {t(key)}
                </Text>
              </View>
            ))}
          </View>

          {/* Plans */}
          <View style={styles.plansStack}>
            <Pressable
              onPress={() => setSelectedPlan('monthly')}
              style={[
                styles.planCard,
                {
                  backgroundColor: selectedPlan === 'monthly' ? palette.tintMint : palette.recessed,
                  borderColor: selectedPlan === 'monthly' ? palette.accent : palette.border,
                },
              ]}
            >
              <Text style={[typography.heading, { color: palette.textPrimary }]}>
                {t('paywall.monthly')}
              </Text>
              <MonoText
                variant="medium"
                style={{
                  color: selectedPlan === 'monthly' ? palette.accent : palette.textPrimary,
                }}
              >
                {t('paywall.priceMonthly')}
              </MonoText>
            </Pressable>

            <Pressable
              onPress={() => setSelectedPlan('yearly')}
              style={[
                styles.planCard,
                {
                  backgroundColor: selectedPlan === 'yearly' ? palette.tintMint : palette.recessed,
                  borderColor: selectedPlan === 'yearly' ? palette.accent : palette.border,
                },
              ]}
            >
              <View style={styles.planLeft}>
                <Text style={[typography.heading, { color: palette.textPrimary }]}>
                  {t('paywall.yearly')}
                </Text>
                <View
                  style={[
                    styles.tagPill,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <MonoText variant="label" style={{ fontSize: 9, color: palette.textSecondary }}>
                    {t('paywall.save58')}
                  </MonoText>
                </View>
              </View>
              <MonoText
                variant="medium"
                style={{
                  color: selectedPlan === 'yearly' ? palette.accent : palette.textPrimary,
                }}
              >
                {t('paywall.priceYearly')}
              </MonoText>
            </Pressable>

            <Pressable
              onPress={() => setSelectedPlan('lifetime')}
              style={[
                styles.planCard,
                {
                  backgroundColor:
                    selectedPlan === 'lifetime' ? palette.tintMint : palette.recessed,
                  borderColor: selectedPlan === 'lifetime' ? palette.accent : palette.border,
                },
              ]}
            >
              <View style={styles.planLeft}>
                <Text style={[typography.heading, { color: palette.textPrimary }]}>
                  {t('paywall.lifetime')}
                </Text>
                <View
                  style={[
                    styles.tagPill,
                    {
                      backgroundColor: hexToRgba(palette.accent, 0.1),
                      borderColor: palette.accent,
                    },
                  ]}
                >
                  <MonoText variant="label" style={{ fontSize: 9, color: palette.accent }}>
                    {t('paywall.oneTime')}
                  </MonoText>
                </View>
              </View>
              <MonoText
                variant="medium"
                style={{
                  color: selectedPlan === 'lifetime' ? palette.accent : palette.textPrimary,
                }}
              >
                {t('paywall.priceLifetime')} {t('paywall.onceSuffix')}
              </MonoText>
            </Pressable>
          </View>

          <Pressable
            disabled={busy}
            onPress={() => {
              void handlePurchase();
            }}
            style={({ pressed }) => [
              styles.ctaBtn,
              { backgroundColor: palette.accent, opacity: pressed || busy ? 0.86 : 1 },
            ]}
          >
            <Text style={[styles.ctaText, { color: palette.onAccent }]}>{ctaLabel}</Text>
          </Pressable>

          {/* App Store-Compliant Footer Links */}
          <View style={styles.footer}>
            <View style={styles.linksRow}>
              <Pressable
                onPress={() => {
                  void handleRestore();
                }}
                hitSlop={6}
              >
                <MonoText variant="small" style={[styles.linkText, { color: palette.textSecondary }]}>
                  {t('paywall.restore')}
                </MonoText>
              </Pressable>
              <MonoText variant="small" style={{ color: palette.textSecondary }}>
                ·
              </MonoText>
              <Pressable
                onPress={() =>
                  Alert.alert(
                    t('paywall.privacy'),
                    'PulseGrid stores 100% of habit data locally on your device. No account or cloud tracking.'
                  )
                }
                hitSlop={6}
              >
                <MonoText variant="small" style={[styles.linkText, { color: palette.textSecondary }]}>
                  {t('paywall.privacy')}
                </MonoText>
              </Pressable>
              <MonoText variant="small" style={{ color: palette.textSecondary }}>
                ·
              </MonoText>
              <Pressable
                onPress={() =>
                  Alert.alert(
                    t('paywall.terms'),
                    'Subscriptions renew automatically unless canceled at least 24 hours before renewal.'
                  )
                }
                hitSlop={6}
              >
                <MonoText variant="small" style={[styles.linkText, { color: palette.textSecondary }]}>
                  {t('paywall.terms')}
                </MonoText>
              </Pressable>
            </View>
            <Text style={[typography.bodySmall, styles.footnote, { color: palette.textSecondary }]}>
              {t('paywall.footnote')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    flexGrow: 1,
  },
  card: {
    borderWidth: 1,
    borderRadius: radii.card + 2,
    padding: spacing.md + 2,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  proBadge: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.well,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  benefitsWell: {
    borderWidth: 1,
    borderRadius: radii.well + 2,
    padding: 13,
    gap: 9,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  plansStack: {
    gap: 9,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii.well + 2,
    paddingHorizontal: 13,
    paddingVertical: 14,
  },
  planLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagPill: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ctaBtn: {
    borderRadius: radii.well + 2,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 2,
  },
  ctaText: {
    fontFamily: fontFamilies.sansBold,
    fontSize: 15,
  },
  footer: {
    gap: 6,
    alignItems: 'center',
  },
  linksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  linkText: {
    fontSize: 10,
  },
  footnote: {
    fontSize: 11,
    textAlign: 'center',
  },
});
