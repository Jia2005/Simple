import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Inbox } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { SecondaryButton } from './SecondaryButton';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onActionPress,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        {icon ?? <Inbox size={28} strokeWidth={1.8} color={colors.primary} />}
      </View>
      <Text style={[typography.cardTitle, styles.title]}>{title}</Text>
      <Text style={[typography.body, styles.description]}>{description}</Text>
      {actionLabel && onActionPress && (
        <View style={styles.actionWrap}>
          <SecondaryButton
            label={actionLabel}
            onPress={onActionPress}
            size="sm"
            fullWidth={false}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  description: {
    textAlign: 'center',
    color: colors.textSecondary,
    maxWidth: 280,
  },
  actionWrap: {
    marginTop: spacing.lg,
  },
});
