import type { SoundPackId } from '@/catalog/shopItems';

export const ALL_FEEDBACK_EVENTS = [
  'habit_checkin',
  'task_complete',
  'focus_complete',
  'critical_focus',
  'level_up',
  'chest_open',
  'error',
] as const;

export type FeedbackEvent = (typeof ALL_FEEDBACK_EVENTS)[number];

export type HapticImpactLevel = 'light' | 'medium' | 'heavy';
export type HapticNotificationLevel = 'success' | 'warning' | 'error';

export interface IHapticsAdapter {
  impact(level: HapticImpactLevel): Promise<void>;
  notify(level: HapticNotificationLevel): Promise<void>;
}

export interface IAudioAdapter {
  playCue(event: FeedbackEvent, packId: SoundPackId): Promise<void>;
}

export interface FeedbackService {
  trigger(event: FeedbackEvent, packId?: SoundPackId): Promise<void>;
  setSoundEnabled(enabled: boolean): void;
  setHapticsEnabled(enabled: boolean): void;
  isSoundEnabled(): boolean;
  isHapticsEnabled(): boolean;
}

export function createFeedbackService(deps: {
  haptics: IHapticsAdapter;
  audio: IAudioAdapter;
}): FeedbackService {
  let soundEnabled = true;
  let hapticsEnabled = true;

  return {
    async trigger(event, packId = 'default') {
      const tasks: Promise<void>[] = [];

      if (hapticsEnabled) {
        if (event === 'level_up' || event === 'critical_focus' || event === 'chest_open') {
          tasks.push(deps.haptics.notify('success'));
        } else if (event === 'error') {
          tasks.push(deps.haptics.notify('error'));
        } else if (event === 'focus_complete') {
          tasks.push(deps.haptics.impact('heavy'));
        } else {
          tasks.push(deps.haptics.impact('medium'));
        }
      }

      if (soundEnabled) {
        tasks.push(deps.audio.playCue(event, packId));
      }

      await Promise.allSettled(tasks);
    },
    setSoundEnabled(enabled) {
      soundEnabled = enabled;
    },
    setHapticsEnabled(enabled) {
      hapticsEnabled = enabled;
    },
    isSoundEnabled: () => soundEnabled,
    isHapticsEnabled: () => hapticsEnabled,
  };
}

const expoHapticsAdapter: IHapticsAdapter = {
  async impact(level) {
    const Haptics = await import('expo-haptics');
    const styleMap = {
      light: Haptics.ImpactFeedbackStyle.Light,
      medium: Haptics.ImpactFeedbackStyle.Medium,
      heavy: Haptics.ImpactFeedbackStyle.Heavy,
    } as const;
    await Haptics.impactAsync(styleMap[level]);
  },
  async notify(level) {
    const Haptics = await import('expo-haptics');
    const typeMap = {
      success: Haptics.NotificationFeedbackType.Success,
      warning: Haptics.NotificationFeedbackType.Warning,
      error: Haptics.NotificationFeedbackType.Error,
    } as const;
    await Haptics.notificationAsync(typeMap[level]);
  },
};

const expoAudioAdapter: IAudioAdapter = {
  async playCue(event, packId) {
    const [{ SOUND_ASSET_REGISTRY }, { createAudioPlayer }] = await Promise.all([
      import('./soundAssetRegistry'),
      import('expo-audio'),
    ]);
    const asset = SOUND_ASSET_REGISTRY[packId]?.[event] ?? SOUND_ASSET_REGISTRY.default[event];
    const player = createAudioPlayer(asset);
    player.play();
    setTimeout(() => {
      try {
        player.remove();
      } catch {
        // Player already released
      }
    }, 1500);
  },
};

export const feedbackService: FeedbackService = createFeedbackService({
  haptics: expoHapticsAdapter,
  audio: expoAudioAdapter,
});
