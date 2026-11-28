import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { colors as staticColors, iconSizes, spacing, typography, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';
import { LanguageSelector } from '@/components/navigation/LanguageSelector';
import { PaytmLogo } from './PaytmLogo';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showLogo?: boolean;
  centerLogo?: boolean;
  showLanguage?: boolean;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  onBackPress?: () => void;
  variant?: 'default' | 'brand' | 'transparent';
  style?: ViewStyle;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  showLogo = false,
  centerLogo = false,
  showLanguage = true,
  leftAccessory,
  rightAccessory,
  onBackPress,
  variant = 'default',
  style,
}: AppHeaderProps) {
  const { colors } = useThemeColors();
  const isBrand = variant === 'brand';

  const handleBack = () => {
    haptics.light();
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <View
      style={[
        styles.container,
        variant === 'default' && {
          backgroundColor: colors.white,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        isBrand && { backgroundColor: staticColors.deepBlue },
        style,
      ]}
    >
      <View style={[styles.leftRow, centerLogo && styles.sideSlot]}>
        {showBack && (
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={({ pressed }) => [
              styles.backBtn,
              { backgroundColor: colors.background },
              isBrand && styles.backBtnBrand,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft
              size={iconSizes.md}
              strokeWidth={iconSizes.strokeWidth}
              color={isBrand ? colors.white : colors.textPrimary}
            />
          </Pressable>
        )}
        {leftAccessory}
        {showLogo && !centerLogo && <PaytmLogo size="md" />}
        {title && (
          <View style={styles.titleBlock}>
            <Text
              style={[
                typography.sectionTitle,
                styles.title,
                { color: isBrand ? '#FFFFFF' : colors.textPrimary },
              ]}
              numberOfLines={1}
            >
              {title}
            </Text>
            {subtitle && (
              <Text
                style={[
                  typography.metadata,
                  { color: isBrand ? 'rgba(255, 255, 255, 0.78)' : colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            )}
          </View>
        )}
      </View>

      {centerLogo && (
        <View style={styles.centerSlot}>
          <PaytmLogo size="md" />
        </View>
      )}

      {(rightAccessory || centerLogo || showLanguage) && (
        <View style={[styles.rightRow, centerLogo && styles.sideSlotRight]}>
          {rightAccessory}
          {showLanguage && (
            <LanguageSelector compact variant={isBrand ? 'brand' : 'default'} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 56,
  },
  defaultBg: {
    backgroundColor: staticColors.white,
    borderBottomWidth: 1,
    borderBottomColor: staticColors.border,
  },
  brandBg: {
    backgroundColor: staticColors.deepBlue,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sideSlot: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  sideSlotRight: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  centerSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: staticColors.background,
  },
  backBtnBrand: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  pressed: {
    opacity: 0.7,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 17,
  },
  brandTitle: {
    color: staticColors.white,
  },
  brandSubtitle: {
    color: 'rgba(255, 255, 255, 0.78)',
  },
});
