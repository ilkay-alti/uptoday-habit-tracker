import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let hapticsEnabledRef = true;

export function setHapticsEnabledCache(enabled: boolean): void {
  hapticsEnabledRef = enabled;
}

export async function triggerHaptic(
  kind: 'light' | 'medium' | 'success' | 'warning'
): Promise<void> {
  if (!hapticsEnabledRef || Platform.OS === 'web') {
    return;
  }
  try {
    if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'warning') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (kind === 'medium') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Ignore on unsupported devices
  }
}
