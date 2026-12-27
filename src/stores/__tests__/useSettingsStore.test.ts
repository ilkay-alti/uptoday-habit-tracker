import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeProgress, resetStores } from '@/test/factories';
import { useSettingsStore } from '../useSettingsStore';

const mocks = vi.hoisted(() => ({
  progressUpdate: vi.fn().mockResolvedValue(undefined),
  setHapticsEnabledCache: vi.fn(),
}));

vi.mock('@/data/repositories/ProgressRepo', () => ({
  ProgressRepo: {
    update: mocks.progressUpdate,
  },
}));

vi.mock('@/services/haptics', () => ({
  setHapticsEnabledCache: mocks.setHapticsEnabledCache,
}));

describe('useSettingsStore', () => {
  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
  });

  it('hydrates all settings and synchronizes the haptics cache', () => {
    const progress = makeProgress({
      activeTheme: 'nordic_ice',
      activeCellShape: 'dot',
      language: 'tr',
      partialCountsForStreak: true,
      weekStartsOn: 0,
      hapticsEnabled: false,
    });

    useSettingsStore.getState().hydrate(progress);
    const s = useSettingsStore.getState();

    expect(s.theme).toBe('nordic_ice');
    expect(s.cellShape).toBe('dot');
    expect(s.language).toBe('tr');
    expect(s.partialCountsForStreak).toBe(true);
    expect(s.weekStartsOn).toBe(0);
    expect(s.hapticsEnabled).toBe(false);
    expect(mocks.setHapticsEnabledCache).toHaveBeenCalledWith(false);
  });

  it('persists every setter mutation via ProgressRepo.update', async () => {
    const s = useSettingsStore.getState();
    await s.setTheme('phosphor_amber');
    await s.setCellShape('capsule');
    await s.setLanguage('tr');
    await s.setPartialCountsForStreak(true);
    await s.setWeekStartsOn(0);
    await s.setHapticsEnabled(false);

    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(1, { activeTheme: 'phosphor_amber' });
    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(2, { activeCellShape: 'capsule' });
    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(3, { language: 'tr' });
    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(4, { partialCountsForStreak: true });
    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(5, { weekStartsOn: 0 });
    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(6, { hapticsEnabled: false });
    expect(mocks.setHapticsEnabledCache).toHaveBeenLastCalledWith(false);
  });
});
