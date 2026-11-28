import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  Gift,
  Home,
  ScanLine,
  Search,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { colors as staticColors, iconSizes, radius, shadows, spacing, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface TabConfig {
  label: string;
  icon: LucideIcon;
}

const TAB_CONFIG: Record<string, TabConfig> = {
  home: { label: 'Home', icon: Home },
  search: { label: 'Search', icon: Search },
  offers: { label: 'Cashback', icon: Gift },
  profile: { label: 'Profile', icon: User },
};

interface AnimatedTabItemProps {
  routeName: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function AnimatedTabItem({
  routeName,
  isFocused,
  onPress,
  onLongPress,
}: AnimatedTabItemProps) {
  const { colors } = useThemeColors();
  const config = TAB_CONFIG[routeName] ?? { label: routeName, icon: Home };
  const Icon = config.icon;
  const scale = useSharedValue(isFocused ? 1.08 : 1);

  useEffect(() => {
    scale.value = withSpring(isFocused ? 1.08 : 1, {
      damping: 16,
      stiffness: 220,
    });
  }, [isFocused, scale]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      onLongPress={onLongPress}
      style={styles.tabItem}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={config.label}
    >
      <View
        style={[
          styles.activePill,
          isFocused && { backgroundColor: colors.surfaceTint },
        ]}
      >
        <Animated.View style={iconAnimatedStyle}>
          <Icon
            size={iconSizes.md}
            strokeWidth={isFocused ? 2.3 : 1.8}
            color={isFocused ? colors.deepBlue : colors.textSecondary}
          />
        </Animated.View>
      </View>
      <Text
        style={[
          styles.tabLabel,
          { color: isFocused ? colors.deepBlue : colors.textSecondary },
          isFocused && styles.tabLabelActive,
        ]}
        numberOfLines={1}
      >
        {config.label}
      </Text>
    </Pressable>
  );
}

export function BottomNavigation({
  state,
  emitter,
  navigateToTab,
  insets,
}: TabBarProps) {
  const { colors } = useThemeColors();
  const leftRoutes = state.routes.slice(0, 2);
  const rightRoutes = state.routes.slice(2);

  const renderTab = (route: (typeof state.routes)[number], index: number) => {
    const isFocused = state.index === index;

    const onPress = () => {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    const onLongPress = () => {
      emitter.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <AnimatedTabItem
        key={route.key}
        routeName={route.name}
        isFocused={isFocused}
        onPress={onPress}
        onLongPress={onLongPress}
      />
    );
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      <View style={styles.barRow}>
        {leftRoutes.map((route, idx) => renderTab(route, idx))}

        {/* Paytm signature center Scan & Pay button */}
        <View style={styles.scanSlot}>
          <Pressable
            onPress={() => {
              haptics.medium();
              router.push('/payments/scan');
            }}
            style={({ pressed }) => [
              styles.scanButton,
              pressed && styles.scanPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Scan and Pay"
          >
            <ScanLine size={22} strokeWidth={2.2} color="#FFFFFF" />
          </Pressable>
          <Text style={[styles.scanLabel, { color: colors.deepBlue }]}>Scan QR</Text>
        </View>

        {rightRoutes.map((route, idx) => renderTab(route, idx + 2))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: staticColors.white,
    borderTopWidth: 1,
    borderTopColor: staticColors.border,
    paddingTop: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
    ...shadows.nav,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    gap: 3,
  },
  activePill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'transparent',
  },
  activePillVisible: {
    backgroundColor: staticColors.surfaceTint,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: staticColors.textSecondary,
  },
  tabLabelActive: {
    fontWeight: '700',
    color: staticColors.deepBlue,
  },
  scanSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    paddingHorizontal: spacing.sm,
    gap: 3,
  },
  scanButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: staticColors.deepBlue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: staticColors.primary,
    ...shadows.elevated,
  },
  scanPressed: {
    transform: [{ scale: 0.94 }],
  },
  scanLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: staticColors.deepBlue,
  },
});
