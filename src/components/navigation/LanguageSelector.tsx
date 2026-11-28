import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Check, ChevronDown, Globe, X } from 'lucide-react-native';
import { SUPPORTED_LANGUAGES, translate, type AppLanguage } from '@/i18n';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, shadows, spacing, typography, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

interface LanguageSelectorProps {
  compact?: boolean;
  variant?: 'default' | 'brand';
}

export function LanguageSelector({
  compact = true,
  variant = 'default',
}: LanguageSelectorProps) {
  const { colors } = useThemeColors();
  const { t, language, setLanguage } = useTranslation();
  const showToast = useAppStore((s) => s.showToast);
  const [open, setOpen] = useState(false);

  const active =
    SUPPORTED_LANGUAGES.find((item) => item.code === language) ?? SUPPORTED_LANGUAGES[0];
  const isBrand = variant === 'brand';

  const handleSelect = (code: AppLanguage) => {
    haptics.selection();
    setLanguage(code);
    setOpen(false);
    const chosen = SUPPORTED_LANGUAGES.find((item) => item.code === code);
    showToast(
      translate(code, 'common.languageChanged'),
      'success',
      chosen ? `${chosen.flag} ${chosen.nativeLabel}` : undefined
    );
  };

  return (
    <>
      <Pressable
        onPress={() => {
          haptics.light();
          setOpen(true);
        }}
        hitSlop={6}
        style={({ pressed }) => [
          styles.trigger,
          compact && styles.triggerCompact,
          {
            backgroundColor: isBrand ? 'rgba(255,255,255,0.14)' : colors.white,
            borderColor: isBrand ? 'rgba(255,255,255,0.28)' : colors.border,
          },
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${t('common.selectLanguage')}: ${active.nativeLabel}`}
      >
        <Globe
          size={compact ? 13 : 15}
          strokeWidth={2}
          color={isBrand ? '#FFFFFF' : colors.deepBlue}
        />
        <Text
          style={[
            styles.triggerLabel,
            compact && styles.triggerLabelCompact,
            { color: isBrand ? '#FFFFFF' : colors.textPrimary },
          ]}
          numberOfLines={1}
        >
          {compact ? active.shortLabel : active.nativeLabel}
        </Text>
        <ChevronDown
          size={compact ? 12 : 14}
          strokeWidth={2.2}
          color={isBrand ? 'rgba(255,255,255,0.85)' : colors.textSecondary}
        />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <Animated.View
          entering={FadeIn.duration(160)}
          exiting={FadeOut.duration(140)}
          style={styles.backdrop}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          />

          <Animated.View
            entering={ZoomIn.duration(180)}
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.white,
                borderColor: colors.border,
              },
              shadows.elevated,
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={[styles.globeBadge, { backgroundColor: colors.surfaceTint }]}>
                  <Globe size={18} color={colors.deepBlue} />
                </View>
                <View style={styles.flex}>
                  <Text style={[typography.sectionTitle, { color: colors.textPrimary }]}>
                    {t('common.selectLanguage')}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {t('common.languageSubtitle')}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceSubtle },
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
              >
                <X size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.optionsList}>
              {SUPPORTED_LANGUAGES.map((option) => {
                const isSelected = option.code === language;
                return (
                  <Pressable
                    key={option.code}
                    onPress={() => handleSelect(option.code)}
                    style={({ pressed }) => [
                      styles.optionRow,
                      {
                        backgroundColor: isSelected
                          ? colors.surfaceTint
                          : colors.surfaceSubtle,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${option.nativeLabel} (${option.englishLabel})`}
                  >
                    <Text style={styles.flag}>{option.flag}</Text>
                    <View style={styles.flex}>
                      <Text
                        style={[
                          typography.bodySemibold,
                          styles.optionNative,
                          {
                            color: isSelected ? colors.deepBlue : colors.textPrimary,
                          },
                        ]}
                      >
                        {option.nativeLabel}
                      </Text>
                      {option.nativeLabel !== option.englishLabel && (
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {option.englishLabel}
                        </Text>
                      )}
                    </View>
                    {isSelected ? (
                      <View style={[styles.checkCircle, { backgroundColor: colors.deepBlue }]}>
                        <Check size={14} strokeWidth={2.6} color="#FFFFFF" />
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.radioOuter,
                          { borderColor: colors.borderStrong },
                        ]}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  triggerCompact: {
    paddingHorizontal: 7,
    paddingVertical: 5,
    gap: 3,
  },
  triggerLabel: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  triggerLabelCompact: {
    fontSize: 11,
    lineHeight: 15,
  },
  pressed: {
    opacity: 0.78,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flex: 1,
  },
  globeBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsList: {
    gap: spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.2,
  },
  flag: {
    fontSize: 20,
  },
  optionNative: {
    lineHeight: 22,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
  },
  flex: {
    flex: 1,
  },
});
