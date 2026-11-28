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

export default function ProfileScreen() {
  const { colors } = useThemeColors();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const cashbackBalance = useAppStore((s) => s.cashbackBalance);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
  const showToast = useAppStore((s) => s.showToast);
  const openDialog = useAppStore((s) => s.openDialog);

  const [editOpen, setEditOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const [infoSheet, setInfoSheet] = useState<{ title: string; body: string } | null>(null);

  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email);
  const [editUpi, setEditUpi] = useState(user.upiId);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const handleSaveProfile = () => {
    if (editName.trim().length < 2) {
      showToast('Enter a valid name', 'error');
      return;
    }
    haptics.success();
    updateUserProfile({
      name: editName.trim(),
      email: editEmail.trim() || user.email,
      upiId: editUpi.trim() || user.upiId,
    });
    setEditOpen(false);
    showToast('Profile updated', 'success', 'Saved to your demo account');
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right']} backgroundColor="#FFFFFF">
      <AppHeader
        title="Profile & UPI"
        rightAccessory={
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/settings');
            }}
            style={[styles.settingsBtn, { backgroundColor: colors.surfaceSubtle }]}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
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
                {user.phone} (Mock)
              </Text>
              <View style={[styles.kycBadge, { backgroundColor: colors.successLight }]}>
                <ShieldCheck size={12} color={colors.success} />
                <Text style={[styles.kycText, { color: colors.success }]}>
                  Full KYC Verified
                </Text>
              </View>
            </View>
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
              accessibilityLabel="Edit profile"
            >
              <Edit3 size={15} color={colors.deepBlue} />
              <Text style={[styles.editText, { color: colors.deepBlue }]}>Edit</Text>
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
                Mock Paytm UPI ID
              </Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {user.upiId}
              </Text>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                Primary: {primaryBank.bankName} {primaryBank.maskedNumber}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptics.light();
                showToast('UPI ID copied', 'success', user.upiId);
              }}
              style={[
                styles.copyBtn,
                { backgroundColor: colors.white, borderColor: colors.border },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Copy UPI ID"
            >
              <Copy size={16} color={colors.deepBlue} />
            </Pressable>
          </View>
        </Card>

        {/* Linked Bank Accounts & Saved Payment Methods */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader
            title="Linked Banks & Saved Methods"
            actionLabel="Manage"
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
                {banks.length} Bank Accounts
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
                {DEMO_CREDIT_CARDS.length} Saved Cards
              </Text>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                UPI Lite {formatINR(user.upiLiteBalance)}
              </Text>
            </Pressable>
          </View>
        </Card>

        {/* Account Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title="Account" />
          <ProfileMenuItem
            icon={<User size={19} color={colors.deepBlue} />}
            title="Profile Settings"
            subtitle="Edit display name, email & UPI handle"
            onPress={() => setEditOpen(true)}
          />
          <ProfileMenuItem
            icon={<Landmark size={19} color={colors.primary} />}
            title="Manage Bank Accounts"
            subtitle={`${banks.length} linked mock banks • Set primary`}
            onPress={() => router.push('/bank')}
          />
          <ProfileMenuItem
            icon={<Wallet size={19} color={colors.deepBlue} />}
            title="UPI Settings"
            subtitle="UPI ID, Self Transfer & UPI Lite"
            onPress={() => router.push('/payments/bank-transfer')}
          />
          <ProfileMenuItem
            icon={<Shield size={19} color={colors.emerald} />}
            title="Privacy Settings"
            subtitle="Search history & hidden transactions"
            onPress={() => router.push('/settings')}
          />
          <ProfileMenuItem
            icon={<Lock size={19} color={colors.amber} />}
            title="Security Settings"
            subtitle="App lock, dark mode & haptics"
            onPress={() => router.push('/settings')}
            showDivider={false}
          />
        </Card>

        {/* Activity Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title="Activity" />
          <ProfileMenuItem
            icon={<History size={19} color={colors.deepBlue} />}
            title="Transaction History"
            subtitle="Balance dashboard, passbook & receipts"
            onPress={() => router.push('/history')}
          />
          <ProfileMenuItem
            icon={<Gift size={19} color={colors.amber} />}
            title="Cashback & Rewards"
            subtitle={`Mock cashback earned: ${formatINR(cashbackBalance)}`}
            onPress={() => router.push('/(tabs)/offers')}
          />
          <ProfileMenuItem
            icon={<Sparkles size={19} color={colors.primary} />}
            title="Offers & Coupons"
            subtitle="Active deals & partner promo codes"
            onPress={() => router.push('/(tabs)/offers')}
            showDivider={false}
          />
        </Card>

        {/* Support Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title="Support" />
          <ProfileMenuItem
            icon={<HelpCircle size={19} color={colors.primary} />}
            title="Help & Support"
            subtitle="24x7 automated demo assistance"
            onPress={() =>
              showToast('24x7 Support Ready', 'info', 'No open disputes on your account')
            }
          />
          <ProfileMenuItem
            icon={<FileText size={19} color={colors.deepBlue} />}
            title="Frequently Asked Questions"
            subtitle="Common questions about this Paytm demo"
            onPress={() => setFaqOpen(true)}
          />
          <ProfileMenuItem
            icon={<MessageCircle size={19} color={colors.emerald} />}
            title="Contact Support"
            subtitle="support@paytm-demo.local"
            onPress={() =>
              showToast('Support ticket created', 'success', 'Demo Ticket #PTM-2026-8841')
            }
            showDivider={false}
          />
        </Card>

        {/* Other Section */}
        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader title="Other" />
          <ProfileMenuItem
            icon={<Info size={19} color={colors.deepBlue} />}
            title="About"
            subtitle="Paytm Mobile Clone • v1.0.0"
            onPress={() =>
              setInfoSheet({
                title: 'About Paytm Demo Clone',
                body: 'Built with React Native, Expo Router, TypeScript, Zustand, and Reanimated as a high-fidelity hackathon fintech UI demonstration. No real financial APIs or transactions are performed.',
              })
            }
          />
          <ProfileMenuItem
            icon={<FileText size={19} color={colors.textSecondary} />}
            title="Terms of Service"
            subtitle="Hackathon demonstration terms"
            onPress={() =>
              setInfoSheet({
                title: 'Demo Terms of Service',
                body: 'All balances, bank accounts, billers, and receipts displayed in this app are fictional mock data stored locally on your device.',
              })
            }
          />
          <ProfileMenuItem
            icon={<ShieldCheck size={19} color={colors.success} />}
            title="Privacy Policy"
            subtitle="Local-only device storage"
            onPress={() =>
              setInfoSheet({
                title: 'Privacy Policy',
                body: 'This demo application does not transmit personal or banking data to any external server. All preferences stay inside local AsyncStorage.',
              })
            }
            showDivider={false}
          />
        </Card>

        <SecondaryButton
          label="Logout of Demo Session"
          icon={<LogOut size={16} color={colors.deepBlue} />}
          onPress={() =>
            openDialog({
              title: 'Logout of Paytm Demo?',
              message:
                'Your local demo balances, theme preferences, and transactions will remain saved on this device.',
              confirmLabel: 'Logout',
              destructive: true,
              onConfirm: () => {
                showToast('Logged out of demo session', 'info');
                router.replace('/(tabs)/home');
              },
            })
          }
        />
      </ScrollView>

      {/* Edit Profile Sheet */}
      <BottomSheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Demo Profile"
        subtitle="Changes persist locally on your device"
      >
        <View style={styles.sheetBody}>
          <Text style={styles.fieldLabel}>Full Name</Text>
          <TextInput
            value={editName}
            onChangeText={setEditName}
            style={styles.input}
            placeholder="Your Name"
          />
          <Text style={styles.fieldLabel}>Email</Text>
          <TextInput
            value={editEmail}
            onChangeText={setEditEmail}
            style={styles.input}
            autoCapitalize="none"
            placeholder="you@paytm.demo"
          />
          <Text style={styles.fieldLabel}>Mock UPI ID</Text>
          <TextInput
            value={editUpi}
            onChangeText={setEditUpi}
            style={styles.input}
            autoCapitalize="none"
            placeholder="9820456129@ptyes"
          />
          <PrimaryButton label="Save Changes" onPress={handleSaveProfile} />
        </View>
      </BottomSheet>

      {/* FAQ Sheet */}
      <BottomSheet
        visible={faqOpen}
        onClose={() => setFaqOpen(false)}
        title="Frequently Asked Questions"
        subtitle="Paytm Hackathon Demo Guide"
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
          <PrimaryButton label="Got It" onPress={() => setInfoSheet(null)} />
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
