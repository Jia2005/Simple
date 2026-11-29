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
  LanguageSelector,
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
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { getInitials } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function HomeScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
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
      showToast(t('home.accountSynced'), 'success', t('home.latestUpiUpdated'));
    }, 700);
  };

  return (
    <ScreenContainer
      edges={['top', 'left', 'right']}
      backgroundColor={appMode === 'ai' ? '#F3F8FF' : '#F6F7F9'}
    >
      {/* Paytm Top Bar: Avatar + Paytm left, Language + Classic|AI + Search + Bell right */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: appMode === 'ai' ? '#F3F8FF' : colors.background },
        ]}
      >
        <View style={styles.topLeft}>
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/(tabs)/profile');
            }}
            style={({ pressed }) => [pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={t('nav.profile')}
          >
            <Avatar
              initials={getInitials(user.name)}
              size={34}
              backgroundColor="#FADCE0"
              textColor="#B91C1C"
            />
          </Pressable>
          <PaytmLogo size="sm" />
        </View>

        <View style={styles.topRight}>
          <LanguageSelector compact />
          <ModeToggle />

          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/(tabs)/search');
            }}
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={t('nav.search')}
          >
            <Search size={19} strokeWidth={2} color={colors.textPrimary} />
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
                ? `${t('notifications.title')}, ${unreadCount}`
                : t('notifications.title')
            }
          >
            <Bell size={19} strokeWidth={2} color={colors.textPrimary} />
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

          {/* LoanMitra Entry Card */}
          <Card style={{ marginHorizontal: 14, marginTop: 10, padding: 14, borderWidth: 1, borderColor: '#BFDBFE', backgroundColor: '#F0F7FF' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#002970' }}>LoanMitra</Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#00BAF2' }}>Borrow Better, Not More.</Text>
            </View>
            <Text style={{ fontSize: 12, color: '#334155', marginBottom: 10 }}>
              Planning another personal loan? Check your debt sustainability and stress-test EMIs before borrowing.
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => useAppStore.getState().setAppMode('ai')}
                style={{ flex: 1, backgroundColor: '#002970', paddingVertical: 11, borderRadius: 10, alignItems: 'center' }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Check my financial health</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/loanmitra/partner')}
                style={{ paddingHorizontal: 14, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: '#002970', backgroundColor: '#FFFFFF', alignItems: 'center' }}
              >
                <Text style={{ color: '#002970', fontWeight: '700', fontSize: 13 }}>Partner</Text>
              </Pressable>
            </View>
          </Card>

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
              title={t('home.recentTransactions')}
              actionLabel={t('common.viewAll')}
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
              {t('home.securedByPaytm')}
            </Text>
          </View>
        </ScrollView>
      )}

      {/* My UPI QR BottomSheet */}
      <BottomSheet
        visible={qrSheetVisible}
        onClose={() => setQrSheetVisible(false)}
        title={t('home.receiveMoneyQr')}
        subtitle={t('home.receiveMoneySubtitle')}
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
              label={t('home.copyUpiId')}
              icon={<Copy size={16} color={colors.deepBlue} />}
              onPress={() => {
                setQrSheetVisible(false);
                showToast(t('home.upiIdCopied'), 'success', user.upiId);
              }}
              style={styles.flexBtn}
            />
            <PrimaryButton
              label={t('common.done')}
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
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
    minHeight: 54,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
