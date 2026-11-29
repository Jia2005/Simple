import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  Gift,
  Home,
  QrCode,
  Search,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { colors as staticColors, iconSizes, radius, shadows, spacing, useThemeColors } from '@/theme';
import { useTranslation } from '@/hooks/useTranslation';
import { haptics } from '@/utils/haptics';

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface TabConfig {
  labelKey: string;
  icon: LucideIcon;
}

const TAB_CONFIG: Record<string, TabConfig> = {
  home: { labelKey: 'nav.home', icon: Home },
  search: { labelKey: 'nav.search', icon: Search },
  offers: { labelKey: 'nav.cashback', icon: Gift },
  profile: { labelKey: 'nav.profile', icon: User },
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
  const { t } = useTranslation();
  const config = TAB_CONFIG[routeName] ?? { labelKey: routeName, icon: Home };
  const label = t(config.labelKey);
  const Icon = config.icon;
  const scale = useSharedValue(isFocused ? 1.06 : 1);

  useEffect(() => {
    scale.value = withSpring(isFocused ? 1.06 : 1, {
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
      accessibilityLabel={label}
    >
      <Animated.View style={iconAnimatedStyle}>
        <Icon
          size={iconSizes.sm + 2}
          strokeWidth={isFocused ? 2.3 : 1.8}
          color={isFocused ? '#0B4696' : colors.textSecondary}
        />
      </Animated.View>
      <Text
        style={[
          styles.tabLabel,
          { color: isFocused ? '#0B4696' : colors.textSecondary },
          isFocused && styles.tabLabelActive,
        ]}
        numberOfLines={1}
      >
        {label}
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
  const { t } = useTranslation();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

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

        {/* Official Paytm-style Floating Royal-Blue Scan QR Pill */}
        <Pressable
          onPress={() => {
            haptics.medium();
            router.push('/payments/scan');
          }}
          style={({ pressed }) => [
            styles.scanPillWrap,
            pressed && styles.scanPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('nav.scanQr')}
        >
          <LinearGradient
            colors={['#1B8BFF', '#0052CC']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.scanPill}
          >
            <QrCode size={18} strokeWidth={2.2} color="#FFFFFF" />
            <Text style={styles.scanPillText} numberOfLines={1}>
              {t('nav.scanQr')}
            </Text>
          </LinearGradient>
        </Pressable>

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
    paddingTop: spacing.xs + 4,
    paddingHorizontal: spacing.sm,
    ...shadows.nav,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  scanPillWrap: {
    marginTop: -24,
    marginHorizontal: spacing.xs,
    borderRadius: radius.full,
    ...shadows.elevated,
  },
  scanPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: '#3B9EFF',
  },
  scanPillText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  scanPressed: {
    transform: [{ scale: 0.95 }],
  },
});
