import { router } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  filterTemplates,
  formatTemplateSpec,
  templateToDraft,
} from '@/components/habit/templateHelpers';
import { HabitIconBadge } from '@/components/ui/HabitIconBadge';
import { MonoText } from '@/components/ui/MonoText';
import { SEED_TEMPLATES } from '@/data/seedTemplates';
import type { HabitTemplate, IconKind, TemplateCategory } from '@/data/types';
import { useI18n } from '@/i18n';
import { canCreateMoreHabits } from '@/services/monetization';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';

const TABS: readonly { id: TemplateCategory; labelKey: string }[] = [
  { id: 'popular', labelKey: 'templates.catPopular' },
  { id: 'focus', labelKey: 'templates.catFocus' },
  { id: 'fitness', labelKey: 'templates.catFitness' },
  { id: 'health', labelKey: 'templates.catHealth' },
  { id: 'quit', labelKey: 'templates.catQuit' },
  { id: 'mindfulness', labelKey: 'templates.catMindfulness' },
  { id: 'finance', labelKey: 'templates.catFinance' },
  { id: 'learning', labelKey: 'templates.catLearning' },
];

export default function TemplatesPickerModal() {
  const { t, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const palette = getThemePalette(useSettingsStore((s) => s.theme));
  const habits = useHabitStore((s) => s.habits);
  const categories = useHabitStore((s) => s.categories);
  const saveHabit = useHabitStore((s) => s.saveHabit);
  const isPro = useMonetizationStore((s) => s.isPro);

  const [category, setCategory] = useState<TemplateCategory>('popular');
  const [query, setQuery] = useState('');
  const [iconKind, setIconKind] = useState<IconKind>('ICON');

  const items = useMemo(
    () => filterTemplates(SEED_TEMPLATES, category, query),
    [category, query]
  );

  const handleQuickAdd = async (tpl: HabitTemplate) => {
    if (!canCreateMoreHabits(habits.length, isPro)) {
      Alert.alert(t('create.freeLimitTitle'), t('create.freeLimitBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('paywall.badge'), onPress: () => router.push('/modals/paywall') },
      ]);
      return;
    }
    await saveHabit(templateToDraft(tpl, locale, iconKind, categories));
    router.dismissAll();
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas }]}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(14, insets.top), borderBottomColor: palette.borderSubtle },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.headerSide}>
          <Text style={[typography.body, { color: palette.textSecondary }]}>
            {t('common.cancel')}
          </Text>
        </Pressable>

        <Text style={[typography.heading, { color: palette.textPrimary }]}>
          {t('templates.title')}
        </Text>

        <View
          style={[
            styles.segWrap,
            { backgroundColor: palette.recessed, borderColor: palette.border },
          ]}
        >
          {(['ICON', 'EMOJI'] as const).map((k) => {
            const active = iconKind === k;
            return (
              <Pressable
                key={k}
                onPress={() => setIconKind(k)}
                style={[styles.segMini, active && { backgroundColor: palette.active }]}
              >
                <MonoText
                  variant="small"
                  style={{ fontSize: 10, color: active ? palette.textPrimary : palette.textSecondary }}
                >
                  {k === 'ICON' ? t('create.icon') : t('create.emoji')}
                </MonoText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.recessed, borderColor: palette.border },
          ]}
        >
          <Search size={15} color={palette.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('templates.searchPlaceholder')}
            placeholderTextColor={palette.textSecondary}
            style={[styles.searchInput, { color: palette.textPrimary }]}
          />
        </View>
      </View>

      <View style={[styles.tabBar, { borderBottomColor: palette.borderSubtle }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScroll}
        >
          {TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setCategory(tab.id)}
                style={styles.tabItem}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? palette.textPrimary : palette.textSecondary },
                  ]}
                >
                  {t(tab.labelKey)}
                </Text>
                <View
                  style={[
                    styles.tabUnderline,
                    { backgroundColor: active ? palette.accent : 'transparent' },
                  ]}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: Math.max(24, insets.bottom) }]}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <Text style={[typography.body, styles.empty, { color: palette.textSecondary }]}>
            {t('templates.empty')}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.replace({
                pathname: '/modals/create-habit',
                params: { templateId: item.id },
              })
            }
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
              pressed && { backgroundColor: palette.active },
            ]}
          >
            <HabitIconBadge
              iconKind={iconKind}
              iconValue={iconKind === 'EMOJI' ? item.emoji : item.iconName}
              color={item.color}
              size={18}
              boxed
            />
            <View style={styles.meta}>
              <Text style={[typography.heading, { color: palette.textPrimary }]} numberOfLines={1}>
                {locale === 'tr' ? item.titleTr : item.titleEn}
              </Text>
              <MonoText variant="label" style={{ color: palette.textSecondary }}>
                {formatTemplateSpec(item, locale)}
              </MonoText>
            </View>
            <Pressable
              onPress={() => {
                void handleQuickAdd(item);
              }}
              style={[
                styles.addBtn,
                { backgroundColor: palette.recessed, borderColor: palette.border },
              ]}
            >
              <MonoText variant="small" style={{ color: palette.textPrimary }}>
                {t('templates.addCta')}
              </MonoText>
            </Pressable>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerSide: {
    minWidth: 56,
  },
  segWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radii.well,
    padding: 2,
    gap: 2,
  },
  segMini: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 11,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13.5,
  },
  tabBar: {
    borderBottomWidth: 1,
  },
  tabScroll: {
    paddingHorizontal: spacing.md,
    gap: 18,
  },
  tabItem: {
    paddingTop: 6,
    gap: 7,
  },
  tabText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12.5,
  },
  tabUnderline: {
    height: 2,
    borderRadius: 1,
  },
  list: {
    padding: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 12,
    gap: 12,
  },
  meta: {
    flex: 1,
    gap: 3,
  },
  addBtn: {
    borderWidth: 1,
    borderRadius: radii.well,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
  },
});
