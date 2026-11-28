import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useThemeColors } from '@/theme';

interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: Edge[];
  backgroundColor?: string;
  statusBarStyle?: 'light' | 'dark' | 'auto';
  keyboardAvoiding?: boolean;
  style?: ViewStyle;
}

export function ScreenContainer({
  children,
  edges = ['top', 'left', 'right'],
  backgroundColor,
  statusBarStyle,
  keyboardAvoiding = false,
  style,
}: ScreenContainerProps) {
  const { colors, isDark } = useThemeColors();
  const resolvedBg =
    backgroundColor &&
    backgroundColor !== '#FFFFFF' &&
    backgroundColor !== '#F5F7FA' &&
    backgroundColor !== '#F6F7F9'
      ? backgroundColor
      : backgroundColor === '#FFFFFF'
        ? colors.white
        : colors.background;

  const resolvedStatus = statusBarStyle ?? (isDark ? 'light' : 'dark');

  const content = keyboardAvoiding ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {children}
    </KeyboardAvoidingView>
  ) : (
    children
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.container, { backgroundColor: resolvedBg }, style]}
    >
      <StatusBar style={resolvedStatus} />
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
});
