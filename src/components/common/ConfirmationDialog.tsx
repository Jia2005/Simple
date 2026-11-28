import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';

export function ConfirmationDialog() {
  const dialog = useAppStore((s) => s.dialog);
  const closeDialog = useAppStore((s) => s.closeDialog);

  if (!dialog) return null;

  const handleConfirm = () => {
    const callback = dialog.onConfirm;
    closeDialog();
    callback();
  };

  return (
    <Modal
      visible={Boolean(dialog)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeDialog}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={closeDialog} />
        <View style={styles.card}>
          <Text style={typography.sectionTitle}>{dialog.title}</Text>
          <Text style={[typography.body, styles.message]}>{dialog.message}</Text>
          <View style={styles.actions}>
            <View style={styles.btnSlot}>
              <SecondaryButton
                label={dialog.cancelLabel ?? 'Cancel'}
                onPress={closeDialog}
                size="sm"
              />
            </View>
            <View style={styles.btnSlot}>
              <PrimaryButton
                label={dialog.confirmLabel ?? 'Confirm'}
                onPress={handleConfirm}
                variant={dialog.destructive ? 'danger' : 'paytm'}
                size="sm"
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadows.elevated,
  },
  message: {
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  btnSlot: {
    flex: 1,
  },
});
