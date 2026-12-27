import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { setHapticsEnabledCache, triggerHaptic } from '../haptics';

const hapticsMocks = vi.hoisted(() => ({
  impactAsync: vi.fn().mockResolvedValue(undefined),
  notificationAsync: vi.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning' },
}));

vi.mock('expo-haptics', () => hapticsMocks);

describe('haptics service', () => {
  beforeEach(() => {
    Platform.OS = 'ios';
    setHapticsEnabledCache(true);
    hapticsMocks.impactAsync.mockClear();
    hapticsMocks.notificationAsync.mockClear();
  });

  it('dispatches the matching Expo haptic call for all 4 feedback kinds', async () => {
    await triggerHaptic('light');
    await triggerHaptic('medium');
    await triggerHaptic('success');
    await triggerHaptic('warning');

    expect(hapticsMocks.impactAsync).toHaveBeenNthCalledWith(1, 'light');
    expect(hapticsMocks.impactAsync).toHaveBeenNthCalledWith(2, 'medium');
    expect(hapticsMocks.notificationAsync).toHaveBeenNthCalledWith(1, 'success');
    expect(hapticsMocks.notificationAsync).toHaveBeenNthCalledWith(2, 'warning');
  });

  it('is a no-op when haptics cache is disabled', async () => {
    setHapticsEnabledCache(false);
    await triggerHaptic('success');
    await triggerHaptic('light');

    expect(hapticsMocks.impactAsync).not.toHaveBeenCalled();
    expect(hapticsMocks.notificationAsync).not.toHaveBeenCalled();
  });

  it('skips native haptic calls on web platform', async () => {
    Platform.OS = 'web';
    await triggerHaptic('medium');

    expect(hapticsMocks.impactAsync).not.toHaveBeenCalled();
    expect(hapticsMocks.notificationAsync).not.toHaveBeenCalled();
  });

  it('swallows native errors without throwing', async () => {
    hapticsMocks.impactAsync.mockRejectedValueOnce(new Error('Unsupported device'));
    await expect(triggerHaptic('medium')).resolves.toBeUndefined();
  });
});
