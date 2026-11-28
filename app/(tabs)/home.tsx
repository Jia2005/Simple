import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Bell, Copy, QrCode, Search, ShieldCheck } from 'lucide-react-native';
import {
  AiModeView,
  Avatar,
  BottomSheet,
  Card,
  CashbackHeroBanner,
  CreditReferBento,
  DoMoreCard,
  FreeToolsCard,
  GrowMoneyCard,
  LoansInsuranceCard,
  ModeToggle,
  PaytmLogo,
  PrimaryButton,
  PromotedBrandsCard,
  RechargeBillsSection,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  TransactionListSkeleton,
  TransactionRow,
  TravelBookingSection,
  UpiQuickActionsCard,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { getInitials } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function HomeScreen() {
  const { colors } = useThemeColors();
  const appMode = useAppStore((s) => s.appMode);
  const user = useAppStore((s) => s.user);
  const transactions = useAppStore((s) => s.transactions);
  const hiddenIds = useAppStore((s) => s.hiddenTransactionIds);
  const notifications = useAppStore((s) => s.notifications);
  const showToast = useAppStore((s) => s.showToast);

  const visibleTransactions = transactions.filter((t) => !hiddenIds.includes(t.id));

  const [refreshing, setRefreshing] = useState(false);
  const [qrSheetVisible, setQrSheetVisible] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      showToast('Account synced', 'success', 'Latest UPI activity updated');
    }, 700);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right']} backgroundColor="#F6F7F9">
      {/* Real Paytm Minimal Top Bar: Blush SK Avatar + Paytm left, Classic|AI + Search + Bell right */}
      <View style={[styles.topBar, { backgroundColor: colors.background }]}>
        <View style={styles.topLeft}>
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/(tabs)/profile');
            }}
            style={({ pressed }) => [pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <Avatar
              initials={getInitials(user.name)}
              size={38}
              backgroundColor="#FADCE0"
              textColor="#B91C1C"
            />
          </Pressable>
          <PaytmLogo size="sm" />
        </View>

        <View style={styles.topRight}>
          <ModeToggle />

          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/(tabs)/search');
            }}
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Search Paytm"
          >
            <Search size={21} strokeWidth={2} color={colors.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/notifications');
            }}
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : 'Notifications'
            }
          >
            <Bell size={21} strokeWidth={2} color={colors.textPrimary} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {appMode === 'ai' ? (
        <AiModeView />
      ) : (
        <ScrollView
          style={[styles.scroll, { backgroundColor: colors.background }]}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary, colors.deepBlue]}
            />
          }
        >
          {/* Top Cashback Hero Banner */}
          <CashbackHeroBanner />

          {/* Card 1: UPI Money Transfer */}
          <UpiQuickActionsCard onShowQr={() => setQrSheetVisible(true)} />

          {/* Card 2: Recharge & Bills */}
          <RechargeBillsSection />

          {/* Bento: Credit Score + Refer & Win + What's New + Quick Pills */}
          <CreditReferBento />

          {/* Card 3: Travel & Tickets */}
          <TravelBookingSection />

          {/* Card 4: Grow Your Money */}
          <GrowMoneyCard />

          {/* Card 5: Loans & Insurance */}
          <LoansInsuranceCard />

          {/* Card 6: Free Tools */}
          <FreeToolsCard />

          {/* Card 7: Do More with Paytm */}
          <DoMoreCard />

          {/* Card 8: Promoted Partner Brands */}
          <PromotedBrandsCard />

          {/* Recent Transactions Preview */}
          <Card padding="lg" style={styles.recentCard}>
            <SectionHeader
              title="Recent Transactions"
              actionLabel="View All"
              onActionPress={() => {
                haptics.light();
                router.push('/history');
              }}
            />
            {refreshing ? (
              <TransactionListSkeleton count={4} />
            ) : (
              visibleTransactions.slice(0, 4).map((txn, idx, arr) => (
                <TransactionRow
                  key={txn.id}
                  transaction={txn}
                  showDivider={idx < arr.length - 1}
                  onPress={(selected) =>
                    router.push({
                      pathname: '/history/[id]',
                      params: { id: selected.id },
                    })
                  }
                />
              ))
            )}
          </Card>

          <View style={styles.trustFooter}>
            <ShieldCheck size={15} strokeWidth={2} color={colors.success} />
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              Secured by Paytm UPI • 256-bit Encrypted Demo
            </Text>
          </View>
        </ScrollView>
      )}

      {/* My UPI QR BottomSheet */}
      <BottomSheet
        visible={qrSheetVisible}
        onClose={() => setQrSheetVisible(false)}
        title="Receive Money via UPI QR"
        subtitle="Scan with any UPI app to pay directly to your primary bank"
      >
        <View style={styles.qrSheetBody}>
          <View style={[styles.qrFrame, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
            <QrCode size={156} strokeWidth={1.5} color={colors.deepBlue} />
          </View>
          <Text style={typography.cardTitle}>{user.name}</Text>
          <Text style={[typography.caption, { color: colors.deepBlue, fontWeight: '600' }]}>
            {user.upiId}
          </Text>
          <View style={styles.qrActions}>
            <SecondaryButton
              label="Copy UPI ID"
              icon={<Copy size={16} color={colors.deepBlue} />}
              onPress={() => {
                setQrSheetVisible(false);
                showToast('UPI ID copied', 'success', user.upiId);
              }}
              style={styles.flexBtn}
            />
            <PrimaryButton
              label="Done"
              onPress={() => setQrSheetVisible(false)}
              style={styles.flexBtn}
            />
          </View>
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    minHeight: 54,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBtn: {
    padding: 2,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -4,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 96,
  },
  recentCard: { marginBottom: spacing.md },
  trustFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
  },
  qrSheetBody: { alignItems: 'center', gap: spacing.sm },
  qrFrame: {
    padding: spacing.xl,
    borderRadius: radius.xl,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  qrActions: { flexDirection: 'row', gap: spacing.md, width: '100%', marginTop: spacing.sm },
  flexBtn: { flex: 1 },
  pressed: { opacity: 0.72 },
});
