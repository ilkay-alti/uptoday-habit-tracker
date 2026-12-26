import { Coins, Gift, Video, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { claimDailyChest } from '@/db/repositories/economyRepo';
import { colors, radii, spacing, typography } from '@/theme/tokens';

interface DailyChestModalProps {
  visible: boolean;
  allDailyTargetsMet: boolean;
  onClose: () => void;
}

export function DailyChestModal({
  visible,
  allDailyTargetsMet,
  onClose,
}: DailyChestModalProps) {
  const { t } = useTranslation();
  const [claimedCoins, setClaimedCoins] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const handleClaim = async (doubleViaAd: boolean) => {
    setLoading(true);
    try {
      const res = await claimDailyChest({ allDailyTargetsMet, doubleViaAd });
      if (res.ok) {
        setClaimedCoins(res.coinsAwarded);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    setClaimedCoins(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleDismiss}>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.card}>
          <Pressable onPress={handleDismiss} style={styles.closeBtn} hitSlop={8}>
            <X size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.iconCircle}>
            {claimedCoins !== null ? (
              <Coins size={34} color={colors.coin} />
            ) : (
              <Gift size={34} color={colors.coin} />
            )}
          </View>

          <Text style={styles.title}>{t('gamification.dailyChest')}</Text>

          {claimedCoins !== null ? (
            <>
              <Text style={styles.rewardText}>
                {t('gamification.chestRewarded', { coins: claimedCoins })}
              </Text>
              <Pressable onPress={handleDismiss} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>{t('common.confirm')}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.subtitle}>{t('gamification.dailyChestReady')}</Text>
              <Pressable
                disabled={loading}
                onPress={() => {
                  void handleClaim(false);
                }}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>{t('gamification.claimChest')}</Text>
              </Pressable>

              <Pressable
                disabled={loading}
                onPress={() => {
                  void handleClaim(true);
                }}
                style={styles.doubleBtn}
              >
                <Video size={15} color={colors.coin} />
                <Text style={styles.doubleBtnText}>{t('gamification.doubleWithAd')}</Text>
              </Pressable>
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.coin,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  closeBtn: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.coinMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.coin,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  rewardText: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.coin,
    borderRadius: radii.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  primaryBtnText: {
    ...typography.h2,
    color: colors.textInverse,
  },
  doubleBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.md,
    paddingVertical: 12,
    backgroundColor: colors.coinMuted,
    borderWidth: 1,
    borderColor: colors.coin,
  },
  doubleBtnText: {
    ...typography.bodyMedium,
    color: colors.coin,
    fontWeight: '700',
  },
});
