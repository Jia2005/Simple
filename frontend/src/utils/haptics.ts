import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAppStore } from '@/store/useAppStore';

function canVibrate(): boolean {
  if (Platform.OS === 'web') return false;
  return useAppStore.getState().hapticsEnabled;
}

export const haptics = {
  light: () => {
    if (canVibrate()) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  },
  medium: () => {
    if (canVibrate()) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  },
  selection: () => {
    if (canVibrate()) {
      Haptics.selectionAsync().catch(() => {});
    }
  },
  success: () => {
    if (canVibrate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  },
  error: () => {
    if (canVibrate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  },
};
