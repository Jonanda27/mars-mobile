import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { BerandaScreen } from '../screens/BerandaScreen';
import { VerifikasiScreen } from '../screens/VerifikasiScreen';
import { LogScreen } from '../screens/LogScreen';
import { TutupHariScreen } from '../screens/TutupHariScreen';
import { DaruratScreen } from '../screens/DaruratScreen';

export type PetugasTabParamList = {
  Verifikasi: undefined;
  Log: undefined;
  Beranda: undefined;
  TutupHari: undefined;
  Darurat: undefined;
};

const Tab = createBottomTabNavigator<PetugasTabParamList>();

const TAB_CONFIG: Record<
  keyof PetugasTabParamList,
  {
    label: string;
    activeIcon: keyof typeof Ionicons.glyphMap;
    inactiveIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  Verifikasi: {
    label: 'Verifikasi',
    activeIcon: 'shield-checkmark',
    inactiveIcon: 'shield-checkmark-outline',
  },
  Log: {
    label: 'Log',
    activeIcon: 'airplane',
    inactiveIcon: 'airplane-outline',
  },
  Beranda: {
    label: 'Beranda',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  TutupHari: {
    label: 'Tutup Hari',
    activeIcon: 'time',
    inactiveIcon: 'time-outline',
  },
  Darurat: {
    label: 'Darurat',
    activeIcon: 'warning',
    inactiveIcon: 'warning-outline',
  },
};

function CustomPetugasTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 8);

  return (
    <View style={styles.barBackdrop}>
      <View style={[styles.barOuter, { paddingBottom: bottomPad }]}>
        <View style={styles.barInner}>
        {state.routes.map((route, index) => {
          const routeName = route.name as keyof PetugasTabParamList;
          const isFocused = state.index === index;
          const config = TAB_CONFIG[routeName];
          const isCenter = routeName === 'Beranda';
          const isDanger = routeName === 'Darurat';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          if (isCenter) {
            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={descriptors[route.key]?.options.tabBarAccessibilityLabel ?? 'Beranda'}
                onPress={onPress}
                onLongPress={onLongPress}
                activeOpacity={0.85}
                style={styles.centerSlot}
              >
                <View
                  style={[
                    styles.centerFab,
                    isFocused ? styles.centerFabActive : styles.centerFabInactive,
                  ]}
                >
                  <Ionicons
                    name={isFocused ? config.activeIcon : config.inactiveIcon}
                    size={25}
                    color={COLORS.white}
                  />
                </View>
                <Text
                  style={[
                    styles.centerLabel,
                    { color: isFocused ? COLORS.primary : COLORS.navy },
                  ]}
                  numberOfLines={1}
                >
                  {config.label}
                </Text>
              </TouchableOpacity>
            );
          }

          const activeColor = isDanger ? COLORS.danger : COLORS.primary;
          const activeBg = isDanger ? COLORS.dangerSoft : COLORS.primarySoft;
          const tintColor = isFocused ? activeColor : COLORS.textMuted;

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={descriptors[route.key]?.options.tabBarAccessibilityLabel ?? config.label}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.75}
              style={styles.sideSlot}
            >
              <View style={[styles.iconPill, isFocused && { backgroundColor: activeBg }]}>
                <Ionicons
                  name={isFocused ? config.activeIcon : config.inactiveIcon}
                  size={20}
                  color={tintColor}
                />
              </View>
              <Text
                style={[
                  styles.sideLabel,
                  { color: tintColor, fontWeight: isFocused ? '800' : '600' },
                ]}
                numberOfLines={1}
              >
                {config.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
    </View>
  );
}

export function PetugasTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Beranda"
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomPetugasTabBar {...props} />}
    >
      <Tab.Screen name="Verifikasi" component={VerifikasiScreen} options={{ title: 'Verifikasi' }} />
      <Tab.Screen name="Log" component={LogScreen} options={{ title: 'Log' }} />
      <Tab.Screen name="Beranda" component={BerandaScreen} options={{ title: 'Beranda' }} />
      <Tab.Screen name="TutupHari" component={TutupHariScreen} options={{ title: 'Tutup Hari' }} />
      <Tab.Screen name="Darurat" component={DaruratScreen} options={{ title: 'Darurat' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  barBackdrop: {
    backgroundColor: COLORS.bg,
  },
  barOuter: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
    paddingTop: 6,
    paddingHorizontal: 6,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 12,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 54,
  },
  sideSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingBottom: 2,
  },
  iconPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sideLabel: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
  centerSlot: {
    flex: 1.15,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  centerFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    marginBottom: 3,
    borderWidth: 4,
    borderColor: COLORS.surface,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 8,
    elevation: 8,
  },
  centerFabActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
  },
  centerFabInactive: {
    backgroundColor: COLORS.navy,
    shadowColor: COLORS.navy,
  },
  centerLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
