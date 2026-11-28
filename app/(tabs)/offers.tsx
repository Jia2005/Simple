import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CheckCircle2,
  Coins,
  Copy,
  Gift,
  Info,
  Sparkles,
  Tag,
} from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  BottomSheet,
  Card,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { gradients, radius, shadows, spacing, typography, useThemeColors } from '@/theme';
import type { OfferItem } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const CATEGORIES = [
  { id: 'all', labelKey: 'common.all' },
  { id: 'upi', labelKey: 'nav.payments' },
  { id: 'recharge', labelKey: 'nav.recharge' },
  { id: 'travel', labelKey: 'offers.travel' },
  { id: 'bills', labelKey: 'nav.cashback' },
  { id: 'shopping', labelKey: 'offers.coupons' },
] as const;

type CategoryId = (typeof CATEGORIES)[number]['id'];

const EXTRA_COUPONS: OfferItem[] = [
  {
    id: 'off-5',
    title: 'Flat ₹150 Off on Swiggy & Zomato via Paytm UPI',
    subtitle: 'Valid on food delivery orders above ₹399',
    brand: 'Partner Coupon',
    cashbackLabel: 'COUPON ₹150',
    code: 'PAYTMFOOD150',
    category: 'shopping',
    expiry: 'Demo expiry: 20 Dec 2026',
    gradient: gradients.paytmBlue,
    minSpend: 399,
    claimed: false,
  },
  {
    id: 'off-6',
    title: 'Buy 1 Get 1 Free Movie Ticket Voucher',
    subtitle: 'Up to ₹250 off on weekend cinema bookings',
    brand: 'Paytm Movies',
    cashbackLabel: 'BOGO OFFER',
    code: 'MOVIEBOGO',
    category: 'shopping',
    expiry: 'Demo expiry: 31 Dec 2026',
    gradient: gradients.navyPromo,
    minSpend: 400,
    claimed: false,
  },
];

export default function OffersAndRewardsScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const user = useAppStore((s) => s.user);
  const storeOffers = useAppStore((s) => s.offers);
  const rewards = useAppStore((s) => s.rewards);
  const cashbackBalance = useAppStore((s) => s.cashbackBalance);
  const claimOffer = useAppStore((s) => s.claimOffer);
  const redeemReward = useAppStore((s) => s.redeemReward);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [detailOffer, setDetailOffer] = useState<OfferItem | null>(null);

  const earnedRewards = rewards.filter((r) => r.status === 'earned');
  const redeemedRewards = rewards.filter((r) => r.status === 'redeemed');

  const allOffers = useMemo(
    () => [...storeOffers, ...EXTRA_COUPONS],
    [storeOffers]
  );

  const filteredOffers = useMemo(() => {
    if (selectedCategory === 'all') return allOffers;
    return allOffers.filter((o) => o.category === selectedCategory);
  }, [allOffers, selectedCategory]);

  const handleCopyCode = (code: string) => {
    haptics.light();
    showToast(t('offers.couponCopied'), 'success', `${t('offers.couponCode')}: ${code}`);
  };

  const handleActivate = (offer: OfferItem) => {
    if (offer.claimed) {
      showToast(t('offers.alreadyActive', { code: offer.code }), 'info');
      return;
    }
    haptics.success();
    claimOffer(offer.id);
    showToast(t('offers.offerActivated'), 'success', offer.code);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right']} backgroundColor="#FFFFFF">
      <AppHeader
        title={t('offers.title')}
        subtitle={t('offers.subtitle')}
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Rewards Overview */}
        <View style={styles.statsRow}>
          <Card variant="tinted" padding="md" style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.white }]}>
              <Gift size={18} color={colors.deepBlue} />
            </View>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              {t('offers.cashbackBalance')}
            </Text>
            <Text style={[typography.currencyMedium, { color: colors.textPrimary }]}>
              {formatINR(cashbackBalance)}
            </Text>
          </Card>

          <Card variant="tinted" padding="md" style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.white }]}>
              <Coins size={18} color={colors.amber} />
            </View>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              {t('offers.cashbackPoints')}
            </Text>
            <Text style={[typography.currencyMedium, { color: colors.textPrimary }]}>
              {user.cashbackPoints.toLocaleString('en-IN')}
            </Text>
          </Card>
        </View>

        {/* Earned Rewards (Ready to Redeem) */}
        {earnedRewards.length > 0 && (
          <Card padding="md" style={styles.rewardsCard}>
            <SectionHeader
              title={t('offers.earnedRewards')}
              subtitle={t('offers.earnedRewardsSub')}
            />
            <View style={styles.rewardList}>
              {earnedRewards.map((reward) => (
                <View
                  key={reward.id}
                  style={[
                    styles.rewardRow,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.rewardIcon, { backgroundColor: colors.amberTint }]}>
                    <Sparkles size={18} color={colors.amber} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                      {reward.title}
                    </Text>
                    <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                      {reward.subtitle}
                    </Text>
                  </View>
                  <PrimaryButton
                    label={`${t('offers.redeem')} ${formatINR(reward.amount)}`}
                    size="sm"
                    fullWidth={false}
                    onPress={() => {
                      haptics.success();
                      redeemReward(reward.id);
                      showToast(
                        `${t('offers.redeemed')} ${formatINR(reward.amount)}!`,
                        'success',
                        t('offers.addedToBalance')
                      );
                    }}
                  />
                </View>
              ))}
            </View>
          </Card>
        )}

        {/* Category Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          {CATEGORIES.map((cat) => (
            <ActionButton
              key={cat.id}
              label={t(cat.labelKey)}
              icon={
                <Tag
                  size={13}
                  color={
                    selectedCategory === cat.id
                      ? '#FFFFFF'
                      : colors.textSecondary
                  }
                />
              }
              active={selectedCategory === cat.id}
              onPress={() => setSelectedCategory(cat.id)}
            />
          ))}
        </ScrollView>

        <SectionHeader
          title={t('offers.availableOffers')}
          subtitle={`${filteredOffers.length} ${t('offers.demoDeals')}`}
        />

        {filteredOffers.length === 0 ? (
          <EmptyState
            title={t('offers.noOffers')}
            description={t('offers.noOffersDesc')}
            actionLabel={t('offers.showAllOffers')}
            onActionPress={() => setSelectedCategory('all')}
          />
        ) : (
          <View style={styles.offerList}>
            {filteredOffers.map((offer) => (
              <View
                key={offer.id}
                style={[
                  styles.offerCardWrap,
                  { backgroundColor: colors.white, borderColor: colors.border },
                ]}
              >
                <LinearGradient
                  colors={offer.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.offerBanner}
                >
                  <View style={styles.bannerTop}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{offer.cashbackLabel}</Text>
                    </View>
                    <Text style={styles.expiryText}>{offer.expiry}</Text>
                  </View>
                  <Text style={styles.offerTitle}>{offer.title}</Text>
                  <Text style={styles.offerSub}>{offer.subtitle}</Text>
                </LinearGradient>

                <View style={styles.offerFooter}>
                  <Pressable
                    onPress={() => handleCopyCode(offer.code)}
                    style={({ pressed }) => [
                      styles.codeChip,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.primary },
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Copy coupon ${offer.code}`}
                  >
                    <Text style={[styles.codeText, { color: colors.deepBlue }]}>
                      {offer.code}
                    </Text>
                    <Copy size={13} color={colors.deepBlue} />
                  </Pressable>

                  <View style={styles.footerBtns}>
                    <Pressable
                      onPress={() => {
                        haptics.light();
                        setDetailOffer(offer);
                      }}
                      style={styles.detailsBtn}
                      accessibilityRole="button"
                    >
                      <Info size={14} color={colors.textSecondary} />
                      <Text style={[styles.detailsText, { color: colors.textSecondary }]}>
                        {t('common.details')}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleActivate(offer)}
                      style={[
                        styles.activateBtn,
                        offer.claimed && { backgroundColor: colors.successLight },
                      ]}
                      accessibilityRole="button"
                    >
                      {offer.claimed ? (
                        <CheckCircle2 size={13} color={colors.success} />
                      ) : (
                        <Sparkles size={13} color="#FFFFFF" />
                      )}
                      <Text
                        style={[
                          styles.activateText,
                          offer.claimed && { color: colors.success },
                        ]}
                      >
                        {offer.claimed ? t('offers.active') : t('offers.activate')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Redeemed Rewards History */}
        {redeemedRewards.length > 0 && (
          <Card padding="md" style={styles.redeemedCard}>
            <SectionHeader title={t('offers.redeemedRewards')} />
            {redeemedRewards.map((item, idx) => (
              <View
                key={item.id}
                style={[
                  styles.redeemedRow,
                  idx < redeemedRewards.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.divider,
                  },
                ]}
              >
                <CheckCircle2 size={18} color={colors.success} />
                <View style={styles.flex}>
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    {item.title}
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {item.date} • {item.subtitle}
                  </Text>
                </View>
                <Text style={[typography.currencySmall, { color: colors.success }]}>
                  +{formatINR(item.amount)}
                </Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>

      {/* Offer Details Modal */}
      <BottomSheet
        visible={Boolean(detailOffer)}
        onClose={() => setDetailOffer(null)}
        title={detailOffer?.brand ?? t('offers.offerDetails')}
        subtitle={detailOffer?.expiry}
      >
        {detailOffer && (
          <View style={styles.modalBody}>
            <Text style={typography.sectionTitle}>{detailOffer.title}</Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {detailOffer.subtitle}
            </Text>

            <View style={styles.termsBox}>
              <View style={styles.termRow}>
                <Text style={typography.caption}>{t('offers.couponCode')}</Text>
                <Text style={typography.bodySemibold}>{detailOffer.code}</Text>
              </View>
              <View style={styles.termRow}>
                <Text style={typography.caption}>{t('offers.minSpend')}</Text>
                <Text style={typography.bodySemibold}>
                  {formatINR(detailOffer.minSpend)}
                </Text>
              </View>
              <View style={[styles.termRow, styles.noBorder]}>
                <Text style={typography.caption}>{t('offers.validity')}</Text>
                <Text style={typography.bodySemibold}>{detailOffer.expiry}</Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <SecondaryButton
                label={t('offers.copyCoupon')}
                icon={<Copy size={15} color={colors.deepBlue} />}
                onPress={() => handleCopyCode(detailOffer.code)}
                style={styles.flexBtn}
              />
              <PrimaryButton
                label={detailOffer.claimed ? t('offers.activated') : t('offers.activateOffer')}
                onPress={() => {
                  handleActivate(detailOffer);
                  setDetailOffer(null);
                }}
                style={styles.flexBtn}
              />
            </View>
          </View>
        )}
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  statCard: { flex: 1, gap: 4 },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  rewardsCard: { marginBottom: spacing.md },
  rewardList: { gap: spacing.sm },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  rewardIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  filterScroll: { marginBottom: spacing.md },
  filterRow: { gap: spacing.sm, paddingRight: spacing.lg },
  offerList: { gap: spacing.md, marginBottom: spacing.md },
  offerCardWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    ...shadows.card,
  },
  offerBanner: { padding: spacing.lg, gap: 6 },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  badgeText: { ...typography.badge, color: '#FFFFFF', fontSize: 10 },
  expiryText: { fontSize: 11, color: 'rgba(255, 255, 255, 0.85)', fontWeight: '500' },
  offerTitle: { ...typography.sectionTitle, color: '#FFFFFF' },
  offerSub: { ...typography.caption, color: 'rgba(255, 255, 255, 0.85)' },
  offerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    gap: spacing.sm,
  },
  codeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  codeText: { ...typography.caption, fontWeight: '800' },
  footerBtns: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  detailsText: { ...typography.caption, fontWeight: '600' },
  activateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#002970',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  activateText: { ...typography.metadata, fontWeight: '700', color: '#FFFFFF' },
  redeemedCard: { marginTop: spacing.xs },
  redeemedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  modalBody: { gap: spacing.md },
  termsBox: {
    borderWidth: 1,
    borderColor: '#E8EDF3',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  termRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  noBorder: { borderBottomWidth: 0 },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs },
  flexBtn: { flex: 1 },
  pressed: { opacity: 0.72 },
});
