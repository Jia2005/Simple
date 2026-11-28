import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

export function ModeToggle() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const appMode = useAppStore((s) => s.appMode);
  const setAppMode = useAppStore((s) => s.setAppMode);

  const isAi = appMode === 'ai';

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
      ]}
      accessibilityRole="tablist"
    >
      <Pressable
        onPress={() => {
          haptics.selection();
          setAppMode('classic');
        }}
        style={[
          styles.pill,
          !isAi && styles.activeClassic,
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: !isAi }}
      >
        <Text
          style={[
            styles.label,
            { color: !isAi ? '#FFFFFF' : colors.textSecondary },
          ]}
        >
          {t('nav.classic')}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => {
          haptics.selection();
          setAppMode('ai');
        }}
        style={[
          styles.pill,
          isAi && { backgroundColor: colors.primary },
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: isAi }}
      >
        <Sparkles size={10} color={isAi ? '#FFFFFF' : colors.primary} />
        <Text
          style={[
            styles.label,
            { color: isAi ? '#FFFFFF' : colors.textSecondary },
          ]}
        >
          {t('nav.ai')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    padding: 2,
    flexShrink: 0,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  activeClassic: {
    backgroundColor: '#002970',
  },
  label: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
