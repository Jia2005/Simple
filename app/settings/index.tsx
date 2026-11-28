import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  Eye,
  Fingerprint,
  LogOut,
  Moon,
  Shield,
  Trash2,
  Vibrate,
  Wallet,
} from 'lucide-react-native';
import {
  AppHeader,
  Card,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: () => void;
  showDivider?: boolean;
}

function SettingToggleRow({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  showDivider = true,
}: ToggleRowProps) {
  const { colors } = useThemeColors();
  return (
    <View
      style={[
        styles.row,
        showDivider && { borderBottomWidth: 1, borderBottomColor: colors.divider },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.surfaceSubtle }]}>
        {icon}
      </View>
      <View style={styles.flex}>
        <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
          {title}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {subtitle}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={() => {
          haptics.selection();
          onValueChange();
        }}
        trackColor={{ false: colors.borderStrong, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { colors } = useThemeColors();
  const darkModeEnabled = useAppStore((s) => s.darkModeEnabled);
  const hapticsEnabled = useAppStore((s) => s.hapticsEnabled);
  const balanceVisible = useAppStore((s) => s.balanceVisible);
  const biometricLockEnabled = useAppStore((s) => s.biometricLockEnabled);
  const notificationsEnabled = useAppStore((s) => s.notificationsEnabled);
  const upiLiteEnabled = useAppStore((s) => s.upiLiteEnabled);
  const hiddenIds = useAppStore((s) => s.hiddenTransactionIds);

  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
  const toggleHaptics = useAppStore((s) => s.toggleHaptics);
  const toggleBalanceVisibility = useAppStore((s) => s.toggleBalanceVisibility);
  const toggleBiometricLock = useAppStore((s) => s.toggleBiometricLock);
  const toggleNotifications = useAppStore((s) => s.toggleNotifications);
  const toggleUpiLite = useAppStore((s) => s.toggleUpiLite);
  const clearRecentSearches = useAppStore((s) => s.clearRecentSearches);
  const openDialog = useAppStore((s) => s.openDialog);
  const showToast = useAppStore((s) => s.showToast);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader title="Settings & Security" subtitle="Manage app preferences" showBack />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <Card padding="md" style={styles.card}>
          <SectionHeader title="Appearance & Interaction" />
          <SettingToggleRow
            icon={<Moon size={19} color={colors.indigo} />}
            title="Dark Mode"
            subtitle="Switch between light and dark Paytm theme"
            value={darkModeEnabled}
            onValueChange={() => {
              toggleDarkMode();
              showToast(
                darkModeEnabled ? 'Light mode enabled' : 'Dark mode enabled',
                'info'
              );
            }}
          />
          <SettingToggleRow
            icon={<Vibrate size={19} color={colors.primary} />}
            title="Haptic Feedback"
            subtitle="Tactile feedback on taps and payments"
            value={hapticsEnabled}
            onValueChange={() => {
              toggleHaptics();
              showToast(
                hapticsEnabled ? 'Haptics turned off' : 'Haptics enabled',
                'info'
              );
            }}
          />
          <SettingToggleRow
            icon={<Bell size={19} color={colors.amber} />}
            title="Notifications"
            subtitle="Payment alerts, bill reminders & cashback"
            value={notificationsEnabled}
            onValueChange={() => {
              toggleNotifications();
              showToast('Notification preference saved', 'info');
            }}
            showDivider={false}
          />
        </Card>

        <Card padding="md" style={styles.card}>
          <SectionHeader title="Security & Privacy" />
          <SettingToggleRow
            icon={<Eye size={19} color={colors.deepBlue} />}
            title="Show Mock Balances by Default"
            subtitle="Display linked bank balances without masking"
            value={balanceVisible}
            onValueChange={() => {
              toggleBalanceVisibility();
              showToast('Balance visibility updated', 'info');
            }}
          />
          <SettingToggleRow
            icon={<Fingerprint size={19} color={colors.emerald} />}
            title="Paytm Security Shield"
            subtitle="Require Face ID / Fingerprint on launch"
            value={biometricLockEnabled}
            onValueChange={() => {
              toggleBiometricLock();
              showToast('Security lock preference updated', 'success');
            }}
          />
          <SettingToggleRow
            icon={<Wallet size={19} color={colors.primary} />}
            title="UPI Lite Quick Pay"
            subtitle="PIN-free payments under ₹500"
            value={upiLiteEnabled}
            onValueChange={() => {
              toggleUpiLite();
              showToast('UPI Lite preference updated', 'info');
            }}
            showDivider={false}
          />
        </Card>

        <Card padding="md" style={styles.card}>
          <SectionHeader
            title="Privacy Data Controls"
            subtitle={
              hiddenIds.length > 0
                ? `${hiddenIds.length} transaction(s) hidden in History`
                : 'No hidden transactions'
            }
          />
          <SecondaryButton
            label="Clear Recent Search History"
            icon={<Trash2 size={16} color={colors.deepBlue} />}
            onPress={() =>
              openDialog({
                title: 'Clear search history?',
                message: 'This removes all saved recent search chips on this device.',
                confirmLabel: 'Clear',
                destructive: true,
                onConfirm: () => {
                  clearRecentSearches();
                  showToast('Search history cleared', 'success');
                },
              })
            }
            style={styles.btnSpacer}
          />

          <SecondaryButton
            label="Logout"
            icon={<LogOut size={16} color={colors.error} />}
            onPress={() =>
              openDialog({
                title: 'Confirm Logout',
                message: 'Sign out of your Paytm demo session and return to Home?',
                confirmLabel: 'Logout',
                destructive: true,
                onConfirm: () => {
                  showToast('Logged out of demo session', 'info');
                  router.replace('/(tabs)/home');
                },
              })
            }
          />
        </Card>

        <View style={styles.footer}>
          <Shield size={14} color={colors.success} />
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            App Version 1.0.0 • Expo SDK 58 • Simulated Demo Build
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  btnSpacer: { marginBottom: spacing.sm },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
});
