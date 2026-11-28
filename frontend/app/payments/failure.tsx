import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { AlertCircle, Home, RotateCcw, XCircle } from 'lucide-react-native';
import {
  Card,
  PaytmLogo,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function PaymentFailureScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    amount?: string;
    recipient?: string;
    bankName?: string;
    reason?: string;
  }>();

  const amountNum = Number(params.amount || 0);
  const recipient = params.recipient || 'Recipient';
  const bankName = params.bankName || 'HDFC Bank •••• 4821';
  const reason =
    params.reason ||
    'Your bank could not process this UPI request right now. No money was debited.';

  const scale = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 14, stiffness: 180 });
  }, [scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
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
          <View style={styles.halo}>
            <Animated.View style={[styles.failCircle, iconStyle]}>
              <XCircle size={44} strokeWidth={2.2} color={colors.white} />
            </Animated.View>
          </View>

          <Text style={styles.failTitle}>{t('transfer.paymentFailed')}</Text>
          <Text style={typography.currencyLarge}>
            {formatINR(amountNum, true)}
          </Text>
          <Text style={typography.bodySemibold}>{recipient}</Text>
          <Text style={typography.caption}>{bankName}</Text>
        </Card>

        <Card padding="lg" style={styles.reasonCard}>
          <View style={styles.reasonHeader}>
            <AlertCircle size={18} color={colors.error} />
            <Text style={typography.cardTitle}>{t('transfer.failureReason')}</Text>
          </View>
          <Text style={[typography.body, styles.reasonText]}>{reason}</Text>
        </Card>

        <PrimaryButton
          label={t('common.retry')}
          icon={<RotateCcw size={16} color={colors.white} />}
          onPress={() => {
            haptics.light();
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/payments/scan');
            }
          }}
        />

        <SecondaryButton
          label={t('nav.home')}
          icon={<Home size={16} color={colors.deepBlue} />}
          onPress={() => {
            haptics.light();
            router.replace('/(tabs)/home');
          }}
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
    backgroundColor: colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  failCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  failTitle: {
    ...typography.sectionTitle,
    color: colors.error,
    fontSize: 18,
  },
  reasonCard: {
    gap: spacing.sm,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  reasonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  reasonText: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
