import { Award, Flame, Sparkles } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { BADGE_CATALOG } from '@/catalog/badges';
import { useAppStore } from '@/store/useAppStore';
import {
  colors,
  radii,
  rankAccentColors,
  spacing,
  typography,
} from '@/theme/tokens';

export function CelebrationModalHost() {
  const { t } = useTranslation();
  const current = useAppStore((s) => s.celebrations[0] ?? null);
  const shiftCelebration = useAppStore((s) => s.shiftCelebration);

  if (!current) {
    return null;
  }

  let accent: string = colors.accent;
  let title = '';
  let body = '';
  let subChip = '';

  if (current.type === 'level_up') {
    accent = rankAccentColors[current.newRank];
    title = t('gamification.levelUp');
    body = t('gamification.habitReachedLevel', {
      habit: current.habitName,
      level: current.newLevel,
    });
    subChip = t(`gamification.ranks.${current.newRank}`);
  } else if (current.type === 'badge_unlock') {
    const def = BADGE_CATALOG.find((b) => b.id === current.badgeId);
    accent = colors.proGold;
    title = t('gamification.badgeUnlocked');
    body = def ? t(def.titleKey) : current.badgeId;
    subChip = def ? t(def.descriptionKey) : '';
  } else {
    accent = colors.streak;
    title = t('gamification.phoenixTitle');
    body = t('gamification.phoenixBody');
    subChip = `+${current.bonusXp} XP · +${current.bonusCoins} ${t('common.coins')}`;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={shiftCelebration}>
      <View style={styles.backdrop}>
        <Animated.View
          entering={ZoomIn.springify().damping(13)}
          style={[styles.card, { borderColor: accent }]}
        >
          <View style={[styles.iconHalo, { borderColor: accent }]}>
            {current.type === 'level_up' ? (
              <Sparkles size={32} color={accent} />
            ) : current.type === 'badge_unlock' ? (
              <Award size={32} color={accent} />
            ) : (
              <Flame size={32} color={accent} />
            )}
          </View>

          <Text style={[styles.title, { color: accent }]}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
          {subChip ? <Text style={styles.subChip}>{subChip}</Text> : null}

          <Pressable
            onPress={shiftCelebration}
            style={[styles.btn, { backgroundColor: accent }]}
          >
            <Text style={styles.btnText}>{t('common.confirm')}</Text>
          </Pressable>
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
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconHalo: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxs,
  },
  title: {
    ...typography.h1,
    textAlign: 'center',
  },
  body: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subChip: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  btn: {
    width: '100%',
    borderRadius: radii.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  btnText: {
    ...typography.h2,
    color: colors.textInverse,
  },
});
