import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  Landmark,
  QrCode,
  ReceiptText,
  UserRoundCheck,
} from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { useTranslation } from '@/hooks/useTranslation';
import { spacing, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

interface UpiQuickActionsCardProps {
  onShowQr: () => void;
}

const UPI_ACTIONS: {
  id: string;
  labelKey: string;
  route: Href;
  Icon: typeof QrCode;
}[] = [
  { id: 'scan', labelKey: 'home.scanAnyQr', route: '/payments/scan', Icon: QrCode },
  { id: 'pay', labelKey: 'home.payAnyone', route: '/payments/contacts', Icon: UserRoundCheck },
  { id: 'bank', labelKey: 'home.toBankSelf', route: '/payments/bank-transfer', Icon: Landmark },
  { id: 'bal', labelKey: 'home.balanceHistory', route: '/history', Icon: ReceiptText },
];

function AnimatedUpiTile({
  label,
  route,
  Icon,
}: {
  label: string;
  route: Href;
  Icon: typeof QrCode;
}) {
  const { colors } = useThemeColors();
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={() => {
        scale.value = withSpring(0.91, { damping: 14, stiffness: 260 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 260 });
      }}
      onPress={() => {
        haptics.light();
        router.push(route);
      }}
      style={styles.actionItem}
      accessibilityRole="button"
      accessibilityLabel={label.replace('\n', ' ')}
    >
      <Animated.View style={[styles.circle, animStyle]}>
        <Icon size={24} strokeWidth={1.9} color="#FFFFFF" />
      </Animated.View>
      <Text style={[styles.label, { color: colors.textPrimary }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function UpiQuickActionsCard({ onShowQr: _onShowQr }: UpiQuickActionsCardProps) {
  const { colors } = useThemeColors();
  const { t } = useTranslation();

  return (
    <Animated.View entering={FadeInDown.duration(360).delay(40)}>
      <Card padding="lg" style={styles.card}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          {t('home.upiMoneyTransfer')}
        </Text>

        <View style={styles.actionsGrid}>
          {UPI_ACTIONS.map((item) => (
            <AnimatedUpiTile
              key={item.id}
              label={t(item.labelKey)}
              route={item.route}
              Icon={item.Icon}
            />
          ))}
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: spacing.lg,
  },
  actionsGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  actionItem: {
    width: '24%',
    alignItems: 'center',
    gap: 8,
  },
  circle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#0B4696',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
});
