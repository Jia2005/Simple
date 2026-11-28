import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme';

export function Toast() {
  const toast = useAppStore((s) => s.toast);
  const hideToast = useAppStore((s) => s.hideToast);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      hideToast();
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  const accentColor =
    toast.variant === 'success'
      ? colors.success
      : toast.variant === 'error'
        ? colors.error
        : toast.variant === 'warning'
          ? colors.warning
          : colors.primary;

  const IconComponent =
    toast.variant === 'success'
      ? CheckCircle2
      : toast.variant === 'error'
        ? XCircle
        : toast.variant === 'warning'
          ? AlertTriangle
          : Info;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: insets.top + spacing.sm }]}
    >
      <View style={[styles.container, { borderLeftColor: accentColor }]}>
        <IconComponent size={20} strokeWidth={2} color={accentColor} />
        <View style={styles.textWrap}>
          <Text style={styles.message} numberOfLines={2}>
            {toast.message}
          </Text>
          {toast.description && (
            <Text style={styles.description} numberOfLines={2}>
              {toast.description}
            </Text>
          )}
        </View>
        <Pressable
          onPress={hideToast}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
        >
          <X size={16} color={colors.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 1000,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.deepBlue,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    ...shadows.elevated,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  message: {
    ...typography.bodySemibold,
    color: colors.white,
    fontSize: 13.5,
  },
  description: {
    ...typography.metadata,
    color: 'rgba(255, 255, 255, 0.78)',
  },
});
