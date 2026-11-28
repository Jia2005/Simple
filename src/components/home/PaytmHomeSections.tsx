import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import {
  Bike,
  Briefcase,
  Gauge,
  Gift,
  HeartPulse,
  Shield,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { PaytmServiceTile, type PaytmIconName } from '@/components/common/PaytmIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { radius, spacing, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

// 1. Top Cashback Hero Banner with Animated Vector Confetti (Screenshot 1)
export function CashbackHeroBanner() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(3, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [floatY]);

  const confettiAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <Animated.View entering={FadeInDown.duration(340)}>
      <Pressable
        onPress={() => {
          haptics.light();
          router.push('/(tabs)/offers');
        }}
        style={({ pressed }) => [styles.heroWrap, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        {/* Vector Confetti Layer */}
        <Animated.View pointerEvents="none" style={[styles.confettiLayer, confettiAnim]}>
          <Svg width="100%" height="118" viewBox="0 0 340 118">
            {/* Green curved ribbon left */}
            <Path d="M22 36 Q32 52 48 48" stroke="#22C55E" strokeWidth="6" strokeLinecap="round" fill="none" />
            {/* Yellow triangle top-left */}
            <Polygon points="44,14 52,22 42,24" fill="#F59E0B" />
            {/* Cyan dot left */}
            <Circle cx="18" cy="68" r="3.5" fill="#38BDF8" />
            {/* Pink triangle bottom-left */}
            <Polygon points="24,96 36,88 32,102" fill="#EC4899" />
            {/* Red curved ribbon right */}
            <Path d="M308 32 Q302 48 286 48" stroke="#EF4444" strokeWidth="6" strokeLinecap="round" fill="none" />
            {/* Green triangle top-right */}
            <Polygon points="282,12 292,16 286,24" fill="#16A34A" />
            {/* Blue triangle bottom-right */}
            <Polygon points="304,86 314,94 302,98" fill="#1D4ED8" />
            {/* Cyan dot right */}
            <Circle cx="322" cy="64" r="3" fill="#00BAF2" />
          </Svg>
        </Animated.View>

        <Text style={[styles.heroGet, { color: colors.textSecondary }]}>{t('home.heroGet')}</Text>
        <View style={styles.heroHeadlineRow}>
          <Text style={styles.heroAmount}>₹5</Text>
          <View style={styles.cashbackWordWrap}>
            <Text style={styles.heroCashbackShadow}>{t('home.heroCashbackWord')}</Text>
            <Text style={styles.heroCashback}>{t('home.heroCashbackWord')}</Text>
          </View>
        </View>
        <Text style={[styles.heroSub, { color: colors.textPrimary }]}>
          {t('home.heroNextPayment')}
        </Text>
        <View style={styles.heroPill}>
          <Text style={styles.heroPillText}>{t('home.heroRechargeVoucher')}</Text>
        </View>
        <Text style={[styles.heroTnc, { color: colors.textMuted }]}>{t('home.tncApply')}</Text>
      </Pressable>
    </Animated.View>
  );
}

// 2. Credit Score + Refer & Win + What's New Bento + Pills (Screenshot 1)
export function CreditReferBento() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(130)} style={styles.sectionGap}>
      <View style={styles.bentoRow}>
        <Card
          padding="lg"
          style={styles.bentoLeft}
          onPress={() => {
            haptics.light();
            router.push('/loans/personal');
          }}
        >
          <View style={styles.bentoIconRing}>
            <Gauge size={24} strokeWidth={1.6} color="#4B5563" />
          </View>
          <View style={styles.bentoLeftBottom}>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary }]}>
              {t('home.creditScore')}
            </Text>
            <Text style={[styles.bentoSub, { color: colors.textSecondary }]}>
              {t('home.creditScoreSub')}
            </Text>
          </View>
        </Card>

        <View style={styles.bentoRightCol}>
          <Card
            padding="md"
            style={styles.bentoRightCard}
            onPress={() => {
              haptics.light();
              router.push('/(tabs)/offers');
            }}
          >
            <Users size={22} strokeWidth={1.6} color="#6B7280" />
            <Text style={[styles.bentoTitle, { color: colors.textPrimary }]}>
              {t('home.referWin')}
            </Text>
          </Card>

          <Card
            padding="md"
            style={styles.bentoRightCard}
            onPress={() => {
              haptics.light();
              router.push('/services');
            }}
          >
            <Zap size={22} strokeWidth={1.6} color="#6B7280" />
            <Text style={[styles.bentoTitle, { color: colors.textPrimary }]}>
              {t('home.whatsNew')}
            </Text>
          </Card>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.quickPillsRow}
        style={styles.quickPillsScroll}
      >
        <Pressable
          onPress={() => router.push('/settings')}
          style={[styles.quickPill, { backgroundColor: colors.white }]}
        >
          <ShieldCheck size={15} color="#0B4696" />
          <Text style={[styles.quickPillText, { color: colors.textPrimary }]}>
            {t('home.upiSafetyTips')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/offers')}
          style={[styles.quickPill, { backgroundColor: colors.white }]}
        >
          <Gift size={15} color="#0B4696" />
          <Text style={[styles.quickPillText, { color: colors.textPrimary }]}>
            {t('home.cashbackOffers')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/bank')}
          style={[styles.quickPill, { backgroundColor: colors.white }]}
        >
          <Wallet size={15} color="#0B4696" />
          <Text style={[styles.quickPillText, { color: colors.textPrimary }]}>
            {t('home.upiLite')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/payments/beneficiaries')}
          style={[styles.quickPill, { backgroundColor: colors.white }]}
        >
          <Users size={15} color="#0B4696" />
          <Text style={[styles.quickPillText, { color: colors.textPrimary }]}>
            {t('home.beneficiaries')}
          </Text>
        </Pressable>
      </ScrollView>
    </Animated.View>
  );
}

// 3. Grow Your Money Card (Screenshot 2)
export function GrowMoneyCard() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const items: { id: string; label: string; route: Href; icon: PaytmIconName }[] = [
    { id: 'gold', label: t('home.saveInGold'), route: '/gold', icon: 'gold' },
    { id: 'silver', label: t('home.saveSilverDaily'), route: '/gold', icon: 'silver' },
    { id: 'mf', label: t('home.mutualFund'), route: '/gold', icon: 'mutual-fund' },
    { id: 'ipo', label: t('home.applyIpos'), route: '/services', icon: 'ipo' },
  ];

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(200)}>
      <Card padding="lg" style={styles.sectionGap}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          {t('home.growYourMoney')}
        </Text>
        <View style={styles.grid4}>
          {items.map((item) => (
            <PaytmServiceTile
              key={item.id}
              icon={item.icon}
              label={item.label}
              onPress={() => router.push(item.route)}
            />
          ))}
        </View>
      </Card>
    </Animated.View>
  );
}

// 4. Loans & Insurance Card (Screenshot 2)
export function LoansInsuranceCard() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const top4: { id: string; label: string; route: Href; icon: PaytmIconName }[] = [
    { id: 'loan', label: t('home.loan'), route: '/loans', icon: 'loan' },
    { id: 'postpaid', label: t('home.paytmPostpaid'), route: '/postpaid', icon: 'postpaid' },
    { id: 'cc', label: t('home.getCreditCard'), route: '/bills/credit-card', icon: 'credit-card' },
    { id: 'car', label: t('home.carInsurance'), route: '/insurance/motor?vehicle=car', icon: 'car-insurance' },
  ];

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(230)}>
      <Card padding="lg" style={styles.sectionGap}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          {t('home.loansAndInsurance')}
        </Text>
        <View style={[styles.grid4, { marginBottom: spacing.lg }]}>
          {top4.map((item) => (
            <PaytmServiceTile
              key={item.id}
              icon={item.icon}
              label={item.label}
              onPress={() => router.push(item.route)}
            />
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subPillsRow}
        >
          <Pressable
            onPress={() => router.push('/insurance/motor?vehicle=bike')}
            style={[styles.subPill, { backgroundColor: colors.surfaceSubtle }]}
          >
            <Bike size={15} color={colors.deepBlue} />
            <Text style={[styles.subPillText, { color: colors.textPrimary }]}>
              {t('home.bikeInsurance')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/insurance/health')}
            style={[styles.subPill, { backgroundColor: colors.surfaceSubtle }]}
          >
            <HeartPulse size={15} color={colors.deepBlue} />
            <Text style={[styles.subPillText, { color: colors.textPrimary }]}>
              {t('home.healthInsurance')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/loans/merchant')}
            style={[styles.subPill, { backgroundColor: colors.surfaceSubtle }]}
          >
            <Briefcase size={15} color={colors.deepBlue} />
            <Text style={[styles.subPillText, { color: colors.textPrimary }]}>
              {t('home.merchantLoan')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/insurance/life')}
            style={[styles.subPill, { backgroundColor: colors.surfaceSubtle }]}
          >
            <Shield size={15} color={colors.deepBlue} />
            <Text style={[styles.subPillText, { color: colors.textPrimary }]}>
              {t('home.termLife')}
            </Text>
          </Pressable>
        </ScrollView>
      </Card>
    </Animated.View>
  );
}

// 5. Free Tools Illustrated & Animated Pastel Cards (Screenshot 3)
export function FreeToolsCard() {
  const { colors, isDark } = useThemeColors();
  const { t } = useTranslation();
  const coinFloat = useSharedValue(0);

  useEffect(() => {
    coinFloat.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(2, { duration: 1400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [coinFloat]);

  const coinAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: coinFloat.value }],
  }));

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(260)}>
      <Card padding="lg" style={styles.sectionGap}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          {t('home.freeTools')}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toolsRow}
        >
          {/* Credit Score Rainbow Gauge Card */}
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/loans/personal');
            }}
            style={[
              styles.toolCard,
              { backgroundColor: isDark ? '#122D24' : '#E6F7EE' },
            ]}
          >
            <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>
              {t('home.checkCreditScore')}
            </Text>
            <View style={styles.gaugeContainer}>
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreNum}>820</Text>
              </View>
              <Svg width="96" height="62" viewBox="0 0 100 65">
                <Defs>
                  <SvgGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0%" stopColor="#EF4444" />
                    <Stop offset="40%" stopColor="#F59E0B" />
                    <Stop offset="70%" stopColor="#84CC16" />
                    <Stop offset="100%" stopColor="#16A34A" />
                  </SvgGradient>
                </Defs>
                <Path
                  d="M12 56 A38 38 0 0 1 88 56"
                  stroke="url(#gaugeGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Needle pointing to 820 */}
                <Path d="M50 56 L74 28" stroke="#0B3578" strokeWidth="4" strokeLinecap="round" />
                <Circle cx="50" cy="56" r="6" fill="#0B3578" />
              </Svg>
            </View>
          </Pressable>

          {/* Round Up Spends In Gold Vault Card */}
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/gold');
            }}
            style={[
              styles.toolCard,
              { backgroundColor: isDark ? '#2E2614' : '#FEF6E0' },
            ]}
          >
            <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>
              {t('home.roundUpGold')}
            </Text>
            <View style={styles.goldIllustration}>
              <Animated.View style={[styles.coinsRow, coinAnim]}>
                <View style={styles.goldCoin}>
                  <Text style={styles.coinRupee}>₹</Text>
                </View>
                <View style={[styles.goldCoin, styles.goldCoinLg]}>
                  <Text style={styles.coinRupee}>₹</Text>
                </View>
              </Animated.View>
              <Svg width="92" height="54" viewBox="0 0 92 54">
                <Rect x="6" y="8" width="80" height="44" rx="8" fill="#FBBF24" />
                <Rect x="14" y="14" width="64" height="32" rx="5" fill="#F59E0B" />
                <Rect x="22" y="34" width="22" height="9" rx="2" fill="#FEF08A" />
                <Rect x="48" y="34" width="22" height="9" rx="2" fill="#FEF08A" />
                <Rect x="34" y="23" width="24" height="9" rx="2" fill="#FDE047" />
              </Svg>
            </View>
          </Pressable>

          {/* Track Your Spends Card */}
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/history');
            }}
            style={[
              styles.toolCard,
              { backgroundColor: isDark ? '#331A22' : '#FDECEF' },
            ]}
          >
            <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>
              {t('home.trackYourSpends')}
            </Text>
            <View style={styles.spendPreview}>
              <View style={styles.spendRow}>
                <View style={[styles.spendDot, { backgroundColor: '#2563EB' }]} />
                <Text style={styles.spendVal}>₹4,600</Text>
              </View>
              <View style={[styles.spendRow, styles.spendHighlight]}>
                <View style={[styles.spendDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={[styles.spendVal, { color: '#0B4696', fontWeight: '800' }]}>
                  ₹10,200
                </Text>
              </View>
              <View style={styles.spendRow}>
                <View style={[styles.spendDot, { backgroundColor: '#0EA5E9' }]} />
                <Text style={styles.spendVal}>₹9,569</Text>
              </View>
              <View style={styles.spendRow}>
                <View style={[styles.spendDot, { backgroundColor: '#16A34A' }]} />
                <Text style={styles.spendVal}>₹5,628</Text>
              </View>
            </View>
          </Pressable>
        </ScrollView>

        <View style={styles.indicatorTrack}>
          <View style={styles.indicatorActive} />
        </View>
      </Card>
    </Animated.View>
  );
}

// 6. Do More with Paytm + App Store 4% Off Pill (Screenshot 3)
export function DoMoreCard() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const items: { id: string; label: string; route: Href; icon: PaytmIconName }[] = [
    { id: 'deals', label: t('home.claimDeals'), route: '/(tabs)/offers', icon: 'deals' },
    { id: 'vouchers', label: t('home.giftVouchers'), route: '/(tabs)/offers', icon: 'vouchers' },
    { id: 'cb', label: t('home.cashbackOffersShort'), route: '/(tabs)/offers', icon: 'cashback' },
    { id: 'all', label: t('home.seeAllServices'), route: '/services', icon: 'all-services' },
  ];

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(290)}>
      <Card padding="lg" style={styles.sectionGap}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          {t('home.doMoreWithPaytm')}
        </Text>
        <View style={[styles.grid4, { marginBottom: spacing.md }]}>
          {items.map((item) => (
            <PaytmServiceTile
              key={item.id}
              icon={item.icon}
              label={item.label}
              onPress={() => router.push(item.route)}
            />
          ))}
        </View>

        <Pressable
          onPress={() => {
            haptics.light();
            router.push('/(tabs)/offers');
          }}
          style={[styles.appStorePill, { backgroundColor: colors.surfaceSubtle }]}
        >
          <View style={styles.appStoreIcon}>
            <Smartphone size={11} color="#FFFFFF" />
          </View>
          <Text style={[styles.appStoreText, { color: colors.textPrimary }]}>
            {t('home.appStoreOff')}
          </Text>
        </Pressable>
      </Card>
    </Animated.View>
  );
}

// 7. Promoted Partner Brands Card (Screenshot 3)
export function PromotedBrandsCard() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();

  const brands: {
    id: string;
    label: string;
    short: string;
    bg: string;
    route: Href;
  }[] = [
    { id: 'b-axis', label: t('home.termPlanPrice'), short: 'A', bg: '#8B1538', route: '/insurance/life' },
    { id: 'b-hdfc', label: 'HDFC Life', short: 'HL', bg: '#DC2626', route: '/insurance/life' },
    { id: 'b-hsbc', label: 'HSBC Credit', short: 'H', bg: '#E11D48', route: '/bills/credit-card' },
    { id: 'b-airtel', label: 'Airtel', short: 'a', bg: '#EF4444', route: '/recharge' },
  ];

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(320)}>
      <Card padding="lg" style={styles.sectionGap}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          {t('home.promoted')}
        </Text>
        <View style={styles.grid4}>
          {brands.map((b) => (
            <Pressable
              key={b.id}
              onPress={() => {
                haptics.light();
                router.push(b.route);
              }}
              style={({ pressed }) => [styles.brandItem, pressed && styles.pressed]}
            >
              <View style={[styles.brandLogoBox, { backgroundColor: b.bg }]}>
                <Text style={styles.brandGlyph}>{b.short}</Text>
              </View>
              <Text style={[styles.brandLabel, { color: colors.textPrimary }]} numberOfLines={2}>
                {b.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sectionGap: { marginBottom: spacing.md },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: spacing.lg,
  },
  heroWrap: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    gap: 2,
    position: 'relative',
  },
  confettiLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 118,
  },
  heroGet: { fontSize: 12, fontWeight: '700' },
  heroHeadlineRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  heroAmount: { fontSize: 34, fontWeight: '900', color: '#0B2D7A', letterSpacing: -1.2 },
  cashbackWordWrap: { position: 'relative' },
  heroCashbackShadow: {
    position: 'absolute',
    top: 2,
    left: 1,
    fontSize: 28,
    fontWeight: '900',
    color: '#0B3578',
    letterSpacing: -0.8,
  },
  heroCashback: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1CB5F0',
    letterSpacing: -0.8,
  },
  heroSub: { fontSize: 13.5, fontWeight: '600', marginTop: 2 },
  heroPill: {
    marginTop: spacing.sm,
    backgroundColor: '#1E509E',
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  heroPillText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  heroTnc: { fontSize: 10, alignSelf: 'flex-end', marginTop: 4 },

  bentoRow: { flexDirection: 'row', gap: spacing.sm + 2 },
  bentoLeft: { flex: 1, justifyContent: 'space-between', minHeight: 134 },
  bentoIconRing: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoLeftBottom: { gap: 4, marginTop: spacing.md },
  bentoRightCol: { flex: 1, gap: spacing.sm + 2 },
  bentoRightCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  bentoTitle: { fontSize: 14.5, fontWeight: '700', letterSpacing: -0.2 },
  bentoSub: { fontSize: 11.5, lineHeight: 15 },
  quickPillsScroll: { marginTop: spacing.sm + 2 },
  quickPillsRow: { gap: spacing.sm },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  quickPillText: { fontSize: 12.5, fontWeight: '600' },

  grid4: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  subPillsRow: { gap: spacing.sm },
  subPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.full,
  },
  subPillText: { fontSize: 12, fontWeight: '600' },

  toolsRow: { gap: spacing.sm + 2 },
  toolCard: {
    width: 132,
    height: 172,
    borderRadius: 16,
    padding: spacing.md,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toolTitle: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '700',
    alignSelf: 'flex-start',
  },
  gaugeContainer: { alignItems: 'center', width: '100%' },
  scoreBadge: {
    alignSelf: 'flex-end',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: -4,
  },
  scoreNum: { fontSize: 11, fontWeight: '800', color: '#16A34A' },
  goldIllustration: { alignItems: 'center', width: '100%' },
  coinsRow: { flexDirection: 'row', gap: 10, marginBottom: -4 },
  goldCoin: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FDE047',
    borderWidth: 1.5,
    borderColor: '#D97706',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldCoinLg: { width: 24, height: 24, borderRadius: 12 },
  coinRupee: { fontSize: 10, fontWeight: '900', color: '#B45309' },
  spendPreview: { width: '100%', gap: 4 },
  spendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.68)',
    borderRadius: 7,
    paddingVertical: 3.5,
    paddingHorizontal: 7,
  },
  spendHighlight: { backgroundColor: '#FFFFFF', elevation: 2 },
  spendDot: { width: 8, height: 8, borderRadius: 4 },
  spendVal: { fontSize: 10, fontWeight: '600', color: '#4B5563' },

  indicatorTrack: {
    alignSelf: 'center',
    width: 34,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  indicatorActive: {
    width: 16,
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#6B7280',
  },

  appStorePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.full,
  },
  appStoreIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0EA5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appStoreText: { fontSize: 12, fontWeight: '600' },

  brandItem: { width: '24%', alignItems: 'center', gap: 7 },
  brandLogoBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandGlyph: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  brandLabel: { fontSize: 11.5, lineHeight: 15, fontWeight: '500', textAlign: 'center' },
  pressed: { opacity: 0.75 },
});
