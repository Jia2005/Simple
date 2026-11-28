import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { Search, X } from 'lucide-react-native';
import { iconSizes, radius, spacing, typography, useThemeColors } from '@/theme';

interface SearchBarProps {
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  editable?: boolean;
  onPress?: () => void;
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
  style?: ViewStyle;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search payments, bills, contacts...',
  editable = true,
  onPress,
  onSubmitEditing,
  autoFocus = false,
  style,
}: SearchBarProps) {
  const { colors } = useThemeColors();

  if (!editable && onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          { backgroundColor: colors.white, borderColor: colors.border },
          pressed && { backgroundColor: colors.surfaceSubtle },
          style,
        ]}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
      >
        <Search
          size={iconSizes.sm}
          strokeWidth={iconSizes.strokeWidth}
          color={colors.textSecondary}
        />
        <Text
          style={[styles.placeholderText, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.white, borderColor: colors.border },
        style,
      ]}
    >
      <Search
        size={iconSizes.sm}
        strokeWidth={iconSizes.strokeWidth}
        color={colors.primary}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.textPrimary }]}
        autoFocus={autoFocus}
        returnKeyType="search"
        onSubmitEditing={onSubmitEditing}
        clearButtonMode="never"
        autoCorrect={false}
      />
      {value.length > 0 && onChangeText && (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={8}
          style={[styles.clearBtn, { backgroundColor: colors.background }]}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <X size={14} strokeWidth={2.2} color={colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    ...typography.body,
    paddingVertical: 0,
  },
  placeholderText: {
    flex: 1,
    ...typography.body,
  },
  clearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
