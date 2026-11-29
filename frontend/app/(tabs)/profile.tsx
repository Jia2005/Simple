import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  ChevronRight,
  Copy,
  CreditCard,
  Edit3,
  FileText,
  Gift,
  HelpCircle,
  History,
  Info,
  Landmark,
  Lock,
  LogOut,
  MessageCircle,
  QrCode,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
} from 'lucide-react-native';
import {
  AppHeader,
  Avatar,
  BottomSheet,
  Card,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { DEMO_CREDIT_CARDS } from '@/data/serviceCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { iconSizes, radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR, getInitials } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

interface MenuItemProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
  showDivider?: boolean;
}

function ProfileMenuItem({
  icon,
  title,
  subtitle,
  onPress,
  showDivider = true,
}: MenuItemProps) {
  const { colors } = useThemeColors();
  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      style={({ pressed }) => [
        styles.menuRow,
        showDivider && { borderBottomWidth: 1, borderBottomColor: colors.divider },
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
    >
      <View style={[styles.menuIcon, { backgroundColor: colors.surfaceSubtle }]}>
        {icon}
      </View>
      <View style={styles.menuText}>
        <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
          {title}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const FAQS = [
  {
    q: 'Are any real financial transactions processed here?',
    a: 'No. Every bank balance, UPI payment, recharge, and bill payment is 100% simulated locally for demonstration.',
  },
  {
    q: 'Where is my transaction history stored?',
    a: 'All demo transactions and preferences persist locally on your device using AsyncStorage via Zustand.',
  },
  {
    q: 'How do I test a failed payment?',
    a: 'Inside any payment confirmation bottom sheet, switch on "Demo: Simulate Bank Decline" before confirming.',
  },
];

const DEMO_PERSONAS = [
  {
    customerId: 'cust_imran',
    name: 'Imran',
    subtitle: 'Delivery partner · Variable income (₹16k–₹42k/mo)',
    email: 'imran@paytm.demo',
    upiId: 'imran@ptyes',
  },
  {
    customerId: 'cust_ramesh',
    name: 'Ramesh',
    subtitle: 'Factory worker · Salaried (₹25k/mo, 2 loans)',
    email: 'ramesh@paytm.demo',
    upiId: 'ramesh@ptyes',
  },
  {
    customerId: 'cust_sunita',
    name: 'Sunita',
    subtitle: 'Independent tailor · Cash-heavy irregular income',
    email: 'sunita@paytm.demo',
    upiId: 'sunita@ptyes',
  },
];

export default function ProfileScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const cashbackBalance = useAppStore((s) => s.cashbackBalance);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
  const showToast = useAppStore((s) => s.showToast);
  const openDialog = useAppStore((s) => s.openDialog);

  const [editOpen, setEditOpen] = useState(false);
  const [switchUserOpen, setSwitchUserOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const [infoSheet, setInfoSheet] = useState<{ title: string; body: string } | null>(null);

  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email);
  const [editUpi, setEditUpi] = useState(user.upiId);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const handleSaveProfile = () => {
    if (editName.trim().length < 2) {
      showToast(t('validation.enterValidName'), 'error');
      return;
    }
    haptics.success();
    updateUserProfile({
      name: editName.trim(),
      email: editEmail.trim() || user.email,
      upiId: editUpi.trim() || user.upiId,
    });
    setEditOpen(false);
    showToast(t('profile.profileUpdated'), 'success', t('profile.savedToDemo'));
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right']} backgroundColor="#FFFFFF">
      <AppHeader
        title={t('profile.title')}
        rightAccessory={
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/settings');
            }}
            style={[styles.settingsBtn, { backgroundColor: colors.surfaceSubtle }]}
            accessibilityRole="button"
            accessibilityLabel={t('nav.settings')}
          >
            <Settings size={iconSizes.sm} color={colors.deepBlue} />
          </Pressable>
        }
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Hero */}
        <Card padding="lg" style={styles.heroCard}>
          <View style={styles.userRow}>
            <Avatar
              initials={getInitials(user.name)}
              size={58}
              backgroundColor="#002970"
              verified={user.kycVerified}
            />
            <View style={styles.userMeta}>
              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                {user.name}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {user.phone}
              </Text>
              <View style={[styles.kycBadge, { backgroundColor: colors.successLight }]}>
                <ShieldCheck size={12} color={colors.success} />
                <Text style={[styles.kycText, { color: colors.success }]}>
                  {t('profile.fullKycVerified')}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => {
                haptics.light();
                setSwitchUserOpen(true);
              }}
              style={[styles.editBtn, { backgroundColor: '#002970', marginRight: 6 }]}
              accessibilityRole="button"
            >
              <User size={14} color="#FFFFFF" />
              <Text style={[styles.editText, { color: '#FFFFFF' }]}>Switch User</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptics.light();
                setEditName(user.name);
                setEditEmail(user.email);
                setEditUpi(user.upiId);
                setEditOpen(true);
              }}
              style={[styles.editBtn, { backgroundColor: colors.surfaceTint }]}
              accessibilityRole="button"
              accessibilityLabel={t('common.edit')}
            >
              <Edit3 size={15} color={colors.deepBlue} />
              <Text style={[styles.editText, { color: colors.deepBlue }]}>{t('common.edit')}</Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.qrPreviewBox,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <View style={[styles.qrIconBox, { backgroundColor: colors.white }]}>
              <QrCode size={42} strokeWidth={1.6} color={colors.deepBlue} />
            </View>
            <View style={styles.qrDetails}>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                {t('profile.paytmUpiId')}
              </Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {user.upiId}
              </Text>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                {t('profile.primaryBank')}: {primaryBank.bankName} {primaryBank.maskedNumber}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptics.light();
                showToast(t('home.upiIdCopied'), 'success', user.upiId);
              }}
              style={[
                styles.copyBtn,
                { backgroundColor: colors.white, borderColor: colors.border },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('home.copyUpiId')}
            >
              <Copy size={16} color={colors.deepBlue} />
            </Pressable>
          </View>
        </Card>

        {/* Linked Bank Accounts & Saved Payment Methods */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader
            title={t('profile.linkedBanksTitle')}
            actionLabel={t('profile.manage')}
            onActionPress={() => router.push('/bank')}
          />
          <View style={styles.savedGrid}>
            <Pressable
              onPress={() => router.push('/bank')}
              style={[
                styles.savedPill,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <Landmark size={18} color={colors.deepBlue} />
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {t('profile.bankAccountsCount', { count: banks.length })}
              </Text>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                HDFC, ICICI, SBI, Axis
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/bills/credit-card')}
              style={[
                styles.savedPill,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <CreditCard size={18} color={colors.primary} />
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {t('profile.savedCardsCount', { count: DEMO_CREDIT_CARDS.length })}
              </Text>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                UPI Lite {formatINR(user.upiLiteBalance)}
              </Text>
            </Pressable>
          </View>
        </Card>

        {/* Account Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title={t('profile.accountSection')} />
          <ProfileMenuItem
            icon={<User size={19} color={colors.deepBlue} />}
            title={t('profile.profileSettings')}
            subtitle={t('profile.profileSettingsSub')}
            onPress={() => setEditOpen(true)}
          />
          <ProfileMenuItem
            icon={<Landmark size={19} color={colors.primary} />}
            title={t('profile.manageBankAccounts')}
            subtitle={t('profile.linkedBanksSub', { count: banks.length })}
            onPress={() => router.push('/bank')}
          />
          <ProfileMenuItem
            icon={<Wallet size={19} color={colors.deepBlue} />}
            title={t('profile.upiSettings')}
            subtitle={t('profile.upiSettingsSub')}
            onPress={() => router.push('/payments/bank-transfer')}
          />
          <ProfileMenuItem
            icon={<Shield size={19} color={colors.emerald} />}
            title={t('profile.privacySettings')}
            subtitle={t('profile.privacySettingsSub')}
            onPress={() => router.push('/settings')}
          />
          <ProfileMenuItem
            icon={<Lock size={19} color={colors.amber} />}
            title={t('profile.securitySettings')}
            subtitle={t('profile.securitySettingsSub')}
            onPress={() => router.push('/settings')}
            showDivider={false}
          />
        </Card>

        {/* Activity Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title={t('profile.activitySection')} />
          <ProfileMenuItem
            icon={<History size={19} color={colors.deepBlue} />}
            title={t('nav.transactions')}
            subtitle={t('profile.txnHistorySub')}
            onPress={() => router.push('/history')}
          />
          <ProfileMenuItem
            icon={<Gift size={19} color={colors.amber} />}
            title={t('profile.cashbackRewards')}
            subtitle={`${t('offers.cashbackBalance')}: ${formatINR(cashbackBalance)}`}
            onPress={() => router.push('/(tabs)/offers')}
          />
          <ProfileMenuItem
            icon={<Sparkles size={19} color={colors.primary} />}
            title={t('profile.offersCoupons')}
            subtitle={t('profile.offersCouponsSub')}
            onPress={() => router.push('/(tabs)/offers')}
            showDivider={false}
          />
        </Card>

        {/* Support Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title={t('nav.support')} />
          <ProfileMenuItem
            icon={<HelpCircle size={19} color={colors.primary} />}
            title={t('profile.helpSupport')}
            subtitle={t('profile.helpSupportSub')}
            onPress={() =>
              showToast(t('profile.supportReady'), 'info', t('profile.noOpenDisputes'))
            }
          />
          <ProfileMenuItem
            icon={<FileText size={19} color={colors.deepBlue} />}
            title={t('profile.faqs')}
            subtitle={t('profile.faqsSub')}
            onPress={() => setFaqOpen(true)}
          />
          <ProfileMenuItem
            icon={<MessageCircle size={19} color={colors.emerald} />}
            title={t('profile.contactSupport')}
            subtitle="support@paytm-demo.local"
            onPress={() =>
              showToast(t('profile.ticketCreated'), 'success', '#PTM-2026-8841')
            }
            showDivider={false}
          />
        </Card>

        {/* Other Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title={t('profile.otherSection')} />
          <ProfileMenuItem
            icon={<Info size={19} color={colors.deepBlue} />}
            title={t('profile.about')}
            subtitle="Paytm Mobile Clone • v1.0.0"
            onPress={() =>
              setInfoSheet({
                title: t('profile.about'),
                body: t('profile.aboutBody'),
              })
            }
          />
          <ProfileMenuItem
            icon={<FileText size={19} color={colors.textSecondary} />}
            title={t('profile.termsOfService')}
            subtitle={t('profile.termsSub')}
            onPress={() =>
              setInfoSheet({
                title: t('profile.termsOfService'),
                body: t('profile.termsBody'),
              })
            }
          />
          <ProfileMenuItem
            icon={<ShieldCheck size={19} color={colors.success} />}
            title={t('profile.privacyPolicy')}
            subtitle={t('profile.privacyPolicySub')}
            onPress={() =>
              setInfoSheet({
                title: t('profile.privacyPolicy'),
                body: t('profile.privacyBody'),
              })
            }
            showDivider={false}
          />
        </Card>

        <SecondaryButton
          label={t('profile.logoutDemo')}
          icon={<LogOut size={16} color={colors.deepBlue} />}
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
      </ScrollView>

      {/* Switch Demo User Sheet */}
      <BottomSheet
        visible={switchUserOpen}
        onClose={() => setSwitchUserOpen(false)}
        title="Switch Demo User"
        subtitle="Select a LoanMitra persona for the hackathon demo"
      >
        <View style={styles.sheetBody}>
          {DEMO_PERSONAS.map((p) => {
            const isCurrent = user.name.toLowerCase() === p.name.toLowerCase();
            return (
              <Pressable
                key={p.customerId}
                onPress={() => {
                  haptics.success();
                  updateUserProfile({
                    name: p.name,
                    email: p.email,
                    upiId: p.upiId,
                  });
                  setSwitchUserOpen(false);
                  showToast(`Switched to ${p.name}`, 'success', 'Active in AI Chat & LoanMitra');
                }}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: isCurrent ? '#002970' : '#E2E8F0',
                  backgroundColor: isCurrent ? '#EFF6FF' : '#FFFFFF',
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#002970' }}>
                  {p.name} {isCurrent ? '(Active)' : ''}
                </Text>
                <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{p.subtitle}</Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      {/* Edit Profile Sheet */}
      <BottomSheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        title={t('profile.editProfile')}
        subtitle={t('profile.editProfileSub')}
      >
        <View style={styles.sheetBody}>
          <Text style={styles.fieldLabel}>{t('loans.fullName')}</Text>
          <TextInput
            value={editName}
            onChangeText={setEditName}
            style={styles.input}
            placeholder={t('loans.fullName')}
          />
          <Text style={styles.fieldLabel}>{t('profile.email')}</Text>
          <TextInput
            value={editEmail}
            onChangeText={setEditEmail}
            style={styles.input}
            autoCapitalize="none"
            placeholder="you@paytm.demo"
          />
          <Text style={styles.fieldLabel}>{t('profile.paytmUpiId')}</Text>
          <TextInput
            value={editUpi}
            onChangeText={setEditUpi}
            style={styles.input}
            autoCapitalize="none"
            placeholder="9820456129@ptyes"
          />
          <PrimaryButton label={t('common.save')} onPress={handleSaveProfile} />
        </View>
      </BottomSheet>

      {/* FAQ Sheet */}
      <BottomSheet
        visible={faqOpen}
        onClose={() => setFaqOpen(false)}
        title={t('profile.faqs')}
        subtitle={t('profile.faqsSub')}
      >
        <View style={styles.sheetBody}>
          {FAQS.map((item) => (
            <View key={item.q} style={styles.faqItem}>
              <Text style={typography.bodySemibold}>{item.q}</Text>
              <Text style={typography.caption}>{item.a}</Text>
            </View>
          ))}
        </View>
      </BottomSheet>

      {/* Legal / About Info Sheet */}
      <BottomSheet
        visible={Boolean(infoSheet)}
        onClose={() => setInfoSheet(null)}
        title={infoSheet?.title}
      >
        <View style={styles.sheetBody}>
          <Text style={typography.body}>{infoSheet?.body}</Text>
          <PrimaryButton label={t('common.done')} onPress={() => setInfoSheet(null)} />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: { marginBottom: spacing.md, gap: spacing.lg },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  userMeta: { flex: 1, gap: 2 },
  kycBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
    marginTop: 4,
  },
  kycText: { fontSize: 11, fontWeight: '700' },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  editText: { fontSize: 12, fontWeight: '700' },
  qrPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
  },
  qrIconBox: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrDetails: { flex: 1, gap: 2 },
  copyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  sectionCard: { marginBottom: spacing.md },
  savedGrid: { flexDirection: 'row', gap: spacing.sm },
  savedPill: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: { flex: 1, gap: 2 },
  pressed: { opacity: 0.72 },
  sheetBody: { gap: spacing.md },
  fieldLabel: { ...typography.caption, fontWeight: '700' },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: '#D0D7E2',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  faqItem: {
    gap: 4,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
});
