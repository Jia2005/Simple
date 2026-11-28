import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Copy, QrCode, ShieldCheck } from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { UPI_MONEY_SERVICES } from '@/constants/services';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

interface UpiQuickActionsCardProps {
  onShowQr: () => void;
}

export function UpiQuickActionsCard({ onShowQr }: UpiQuickActionsCardProps) {
  const user = useAppStore((s) => s.user);
  const showToast = useAppStore((s) => s.showToast);

  return (
    <Card padding="md" style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={typography.sectionTitle}>UPI Money Transfer</Text>
        <View style={styles.verifiedPill}>
          <ShieldCheck size={12} strokeWidth={2.2} color={colors.success} />
          <Text style={styles.verifiedText}>UPI Verified</Text>
        </View>
      </View>

      <View style={styles.actionsGrid}>
        {UPI_MONEY_SERVICES.map((service) => (
          <ServiceIcon
            key={service.id}
            icon={service.icon}
            label={service.label}
            tintBg={service.tintBg}
            iconColor={service.iconColor}
            size="lg"
            onPress={() => router.push(service.route)}
          />
        ))}
      </View>

      <View style={styles.upiStrip}>
        <Pressable
          onPress={() => {
            haptics.light();
            showToast('UPI ID copied', 'success', user.upiId);
          }}
          style={({ pressed }) => [styles.upiIdBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Copy UPI ID"
        >
          <Text style={styles.upiIdLabel} numberOfLines={1}>
            UPI ID: {user.upiId}
          </Text>
          <Copy size={12} color={colors.deepBlue} />
        </Pressable>

        <View style={styles.stripRight}>
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/bank');
            }}
            style={({ pressed }) => [styles.litePill, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.liteText}>
              Lite {formatINR(user.upiLiteBalance)}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              haptics.light();
              onShowQr();
            }}
            style={({ pressed }) => [styles.qrBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Show My QR"
          >
            <QrCode size={14} strokeWidth={2.1} color={colors.deepBlue} />
            <Text style={styles.qrText}>QR</Text>
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
    backgroundColor: colors.white,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  verifiedText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.success,
  },
  actionsGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  upiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    paddingHorizontal: spacing.sm + 2,
    paddingBottom: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: 'rgba(0, 186, 242, 0.16)',
  },
  upiIdBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  upiIdLabel: {
    ...typography.metadata,
    color: colors.deepBlue,
    fontWeight: '600',
    flexShrink: 1,
  },
  stripRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  litePill: {
    backgroundColor: colors.surfaceBlueLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  liteText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  qrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.white,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qrText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  pressed: {
    opacity: 0.72,
  },
});
