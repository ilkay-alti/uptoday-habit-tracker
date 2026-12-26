import type { SoundPackId } from '@/catalog/shopItems';
import type { FeedbackEvent } from './feedback';

export const SOUND_ASSET_REGISTRY: Record<SoundPackId, Record<FeedbackEvent, number>> = {
  default: {
    habit_checkin: require('../../assets/sounds/default/habit_checkin.wav'),
    task_complete: require('../../assets/sounds/default/task_complete.wav'),
    focus_complete: require('../../assets/sounds/default/focus_complete.wav'),
    critical_focus: require('../../assets/sounds/default/critical_focus.wav'),
    level_up: require('../../assets/sounds/default/level_up.wav'),
    chest_open: require('../../assets/sounds/default/chest_open.wav'),
    error: require('../../assets/sounds/default/error.wav'),
  },
  mechanical_keyboard: {
    habit_checkin: require('../../assets/sounds/mechanical_keyboard/habit_checkin.wav'),
    task_complete: require('../../assets/sounds/mechanical_keyboard/task_complete.wav'),
    focus_complete: require('../../assets/sounds/mechanical_keyboard/focus_complete.wav'),
    critical_focus: require('../../assets/sounds/mechanical_keyboard/critical_focus.wav'),
    level_up: require('../../assets/sounds/mechanical_keyboard/level_up.wav'),
    chest_open: require('../../assets/sounds/mechanical_keyboard/chest_open.wav'),
    error: require('../../assets/sounds/mechanical_keyboard/error.wav'),
  },
  crystal_chime: {
    habit_checkin: require('../../assets/sounds/crystal_chime/habit_checkin.wav'),
    task_complete: require('../../assets/sounds/crystal_chime/task_complete.wav'),
    focus_complete: require('../../assets/sounds/crystal_chime/focus_complete.wav'),
    critical_focus: require('../../assets/sounds/crystal_chime/critical_focus.wav'),
    level_up: require('../../assets/sounds/crystal_chime/level_up.wav'),
    chest_open: require('../../assets/sounds/crystal_chime/chest_open.wav'),
    error: require('../../assets/sounds/crystal_chime/error.wav'),
  },
  retro_8bit: {
    habit_checkin: require('../../assets/sounds/retro_8bit/habit_checkin.wav'),
    task_complete: require('../../assets/sounds/retro_8bit/task_complete.wav'),
    focus_complete: require('../../assets/sounds/retro_8bit/focus_complete.wav'),
    critical_focus: require('../../assets/sounds/retro_8bit/critical_focus.wav'),
    level_up: require('../../assets/sounds/retro_8bit/level_up.wav'),
    chest_open: require('../../assets/sounds/retro_8bit/chest_open.wav'),
    error: require('../../assets/sounds/retro_8bit/error.wav'),
  },
  lofi_rain: {
    habit_checkin: require('../../assets/sounds/lofi_rain/habit_checkin.wav'),
    task_complete: require('../../assets/sounds/lofi_rain/task_complete.wav'),
    focus_complete: require('../../assets/sounds/lofi_rain/focus_complete.wav'),
    critical_focus: require('../../assets/sounds/lofi_rain/critical_focus.wav'),
    level_up: require('../../assets/sounds/lofi_rain/level_up.wav'),
    chest_open: require('../../assets/sounds/lofi_rain/chest_open.wav'),
    error: require('../../assets/sounds/lofi_rain/error.wav'),
  },
};
