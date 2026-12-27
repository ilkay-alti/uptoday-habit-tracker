import { router, Tabs } from 'expo-router';
import { BarChart3, LayoutGrid, Plus, Vault } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getThemePalette } from '@/theme/themes';
import { fontFamilies, radii } from '@/theme/tokens';

export default function TabsLayout() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const themeId = useSettingsStore((s) => s.theme);
  const palette = getThemePalette(themeId);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.canvas },
      }}
      tabBar={(props) => {
        const currentRoute = props.state.routes[props.state.index]?.name;
        const navItems = [
          { name: 'index', label: t('tabs.habits'), Icon: LayoutGrid },
          { name: 'insights', label: t('tabs.insights'), Icon: BarChart3 },
          { name: 'vault', label: t('tabs.vault'), Icon: Vault },
        ] as const;

        return (
          <View
            style={[
              styles.bar,
              {
                backgroundColor: palette.canvas,
                borderTopColor: palette.borderSubtle,
                paddingBottom: Math.max(10, insets.bottom),
              },
            ]}
          >
            <View style={styles.tabsRow}>
              {navItems.map(({ name, label, Icon }) => {
                const routeObj = props.state.routes.find((r) => r.name === name);
                const active = currentRoute === name;
                return (
                  <Pressable
                    key={name}
                    onPress={() => {
                      if (routeObj) {
                        props.navigateToTab(routeObj.key);
                      }
                    }}
                    style={styles.tabItem}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={label}
                  >
                    <Icon
                      size={18}
                      color={active ? palette.textPrimary : palette.textSecondary}
                      strokeWidth={active ? 2.2 : 1.7}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        { color: active ? palette.textPrimary : palette.textSecondary },
                      ]}
                    >
                      {label}
                    </Text>
                    <View
                      style={[
                        styles.activeDot,
                        { backgroundColor: active ? palette.accent : 'transparent' },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => router.push('/modals/create-habit')}
              style={[styles.plusBtn, { backgroundColor: palette.textPrimary }]}
              accessibilityLabel={t('create.titleNew')}
            >
              <Plus size={22} color={palette.canvas} strokeWidth={2.5} />
            </Pressable>
          </View>
        );
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="insights" />
      <Tabs.Screen name="vault" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  tabsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
    minWidth: 64,
  },
  tabLabel: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 10,
    lineHeight: 13,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  plusBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.well + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
});
