import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  Eye,
  Fingerprint,
  Globe,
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
  LanguageSelector,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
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
  const { t } = useTranslation();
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
      <AppHeader
        title={t('profile.settingsSecurity')}
        subtitle={t('profile.managePreferences')}
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <Card padding="md" style={styles.card}>
          <SectionHeader title={t('profile.appLanguage')} />
          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceTint }]}>
              <Globe size={19} color={colors.deepBlue} />
            </View>
            <View style={styles.flex}>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {t('common.selectLanguage')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('common.languageSubtitle')}
              </Text>
            </View>
            <LanguageSelector compact={false} />
          </View>
        </Card>

        <Card padding="md" style={styles.card}>
          <SectionHeader title={t('profile.appearanceInteraction')} />
          <SettingToggleRow
            icon={<Moon size={19} color={colors.indigo} />}
            title={t('profile.darkMode')}
            subtitle={t('profile.darkModeDesc')}
            value={darkModeEnabled}
            onValueChange={() => {
              toggleDarkMode();
              showToast(
                darkModeEnabled ? t('profile.lightModeEnabled') : t('profile.darkModeEnabled'),
                'info'
              );
            }}
          />
          <SettingToggleRow
            icon={<Vibrate size={19} color={colors.primary} />}
            title={t('profile.hapticFeedback')}
            subtitle={t('profile.hapticFeedbackDesc')}
            value={hapticsEnabled}
            onValueChange={() => {
              toggleHaptics();
              showToast(
                hapticsEnabled ? t('profile.hapticsOff') : t('profile.hapticsOn'),
                'info'
              );
            }}
          />
          <SettingToggleRow
            icon={<Bell size={19} color={colors.amber} />}
            title={t('notifications.title')}
            subtitle={t('profile.notificationsDesc')}
            value={notificationsEnabled}
            onValueChange={() => {
              toggleNotifications();
              showToast(t('profile.notificationSaved'), 'info');
            }}
            showDivider={false}
          />
        </Card>

        <Card padding="md" style={styles.card}>
          <SectionHeader title={t('profile.securityPrivacy')} />
          <SettingToggleRow
            icon={<Eye size={19} color={colors.deepBlue} />}
            title={t('profile.showMockBalances')}
            subtitle={t('profile.showMockBalancesDesc')}
            value={balanceVisible}
            onValueChange={() => {
              toggleBalanceVisibility();
              showToast(t('profile.balanceVisUpdated'), 'info');
            }}
          />
          <SettingToggleRow
            icon={<Fingerprint size={19} color={colors.emerald} />}
            title={t('profile.securityShield')}
            subtitle={t('profile.securityShieldDesc')}
            value={biometricLockEnabled}
            onValueChange={() => {
              toggleBiometricLock();
              showToast(t('profile.securityLockUpdated'), 'success');
            }}
          />
          <SettingToggleRow
            icon={<Wallet size={19} color={colors.primary} />}
            title={t('profile.upiLiteQuickPay')}
            subtitle={t('profile.upiLiteQuickPayDesc')}
            value={upiLiteEnabled}
            onValueChange={() => {
              toggleUpiLite();
              showToast(t('profile.upiLiteUpdated'), 'info');
            }}
            showDivider={false}
          />
        </Card>

        <Card padding="md" style={styles.card}>
          <SectionHeader
            title={t('profile.privacyDataControls')}
            subtitle={
              hiddenIds.length > 0
                ? t('profile.hiddenCount', { count: hiddenIds.length })
                : t('profile.noHiddenTransactions')
            }
          />
          <SecondaryButton
            label={t('profile.clearSearchHistory')}
            icon={<Trash2 size={16} color={colors.deepBlue} />}
            onPress={() =>
              openDialog({
                title: t('profile.clearSearchTitle'),
                message: t('profile.clearSearchMessage'),
                confirmLabel: t('common.clear'),
                destructive: true,
                onConfirm: () => {
                  clearRecentSearches();
                  showToast(t('profile.searchCleared'), 'success');
                },
              })
            }
            style={styles.btnSpacer}
          />

          <SecondaryButton
            label={t('nav.logout')}
            icon={<LogOut size={16} color={colors.error} />}
            onPress={() =>
              openDialog({
                title: t('profile.confirmLogout'),
                message: t('profile.confirmLogoutMsg'),
                confirmLabel: t('nav.logout'),
                destructive: true,
                onConfirm: () => {
                  showToast(t('profile.loggedOutDemo'), 'info');
                  router.replace('/(tabs)/home');
                },
              })
            }
          />
        </Card>

        <View style={styles.footer}>
          <Shield size={14} color={colors.success} />
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            {t('profile.versionFooter')}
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
