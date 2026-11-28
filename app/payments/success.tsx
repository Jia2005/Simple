import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  CheckCircle2,
  Download,
  History,
  Home,
  Share2,
} from 'lucide-react-native';
import {
  Card,
  PaytmLogo,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function PaymentSuccessScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    txnId?: string;
    upiRef?: string;
    amount?: string;
    recipient?: string;
    recipientUpi?: string;
    bankName?: string;
    date?: string;
  }>();

  const showToast = useAppStore((s) => s.showToast);

  const amountNum = Number(params.amount || 0);
  const recipient = params.recipient || 'Merchant';
  const recipientUpi = params.recipientUpi || 'verified@ptyes';
  const bankName = params.bankName || 'HDFC Bank •••• 4821';
  const upiRef = params.upiRef || `PTM${Date.now().toString().slice(-10)}`;
  const dateLabel = params.date || 'Today';

  const scale = useSharedValue(0.3);
  const ringOpacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 180 });
    ringOpacity.value = withDelay(150, withTiming(1, { duration: 400 }));
  }, [scale, ringOpacity]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
  }));

  return (
    <ScreenContainer
      edges={['top', 'left', 'right', 'bottom']}
      backgroundColor={colors.background}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoWrap}>
          <PaytmLogo size="md" />
        </View>

        <Card padding="lg" style={styles.heroCard}>
          <Animated.View style={[styles.halo, haloStyle]}>
            <Animated.View style={[styles.checkCircle, iconStyle]}>
              <CheckCircle2 size={44} strokeWidth={2.2} color={colors.white} />
            </Animated.View>
          </Animated.View>

          <Text style={styles.statusTitle}>{t('transfer.paymentSuccess')}</Text>
          <Text style={typography.currencyLarge}>
            {formatINR(amountNum, true)}
          </Text>
          <Text style={typography.bodySemibold}>{t('transfer.paidTo')} {recipient}</Text>
          <Text style={typography.caption}>{recipientUpi}</Text>
        </Card>

        <Card padding="lg" style={styles.receiptCard}>
          <View style={styles.row}>
            <Text style={typography.caption}>{t('history.dateTime')}</Text>
            <Text style={typography.bodySemibold}>{dateLabel}</Text>
          </View>
          <View style={styles.row}>
            <Text style={typography.caption}>{t('history.transactionId')}</Text>
            <Text style={typography.bodySemibold}>{upiRef}</Text>
          </View>
          <View style={styles.row}>
            <Text style={typography.caption}>{t('history.paymentMethod')}</Text>
            <Text style={typography.bodySemibold}>{bankName}</Text>
          </View>
          <View style={[styles.row, styles.noBorder]}>
            <Text style={typography.caption}>{t('history.status')}</Text>
            <Text style={[typography.bodySemibold, { color: colors.success }]}>
              {t('history.completed')}
            </Text>
          </View>
        </Card>

        <View style={styles.secondaryRow}>
          <SecondaryButton
            label={t('common.download')}
            icon={<Download size={15} color={colors.deepBlue} />}
            onPress={() => {
              haptics.light();
              showToast(t('history.receiptSaved'), 'success', upiRef);
            }}
            style={styles.flexBtn}
          />
          <SecondaryButton
            label={t('history.shareReceipt')}
            icon={<Share2 size={15} color={colors.deepBlue} />}
            onPress={() => {
              haptics.light();
              showToast(t('history.shareReceipt'), 'info', `${formatINR(amountNum)} — ${recipient}`);
            }}
            style={styles.flexBtn}
          />
        </View>

        <PrimaryButton
          label={t('common.done')}
          icon={<Home size={16} color={colors.white} />}
          variant="navy"
          onPress={() => {
            haptics.light();
            router.replace('/(tabs)/home');
          }}
        />

        <SecondaryButton
          label={t('nav.transactions')}
          icon={<History size={15} color={colors.deepBlue} />}
          onPress={() => {
            haptics.light();
            router.replace('/history');
          }}
          style={styles.historyBtn}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  logoWrap: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  heroCard: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  halo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    ...typography.sectionTitle,
    color: colors.success,
    fontSize: 18,
  },
  receiptCard: {
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    gap: spacing.md,
  },
  noBorder: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexBtn: { flex: 1 },
  historyBtn: { marginTop: 0 },
});
