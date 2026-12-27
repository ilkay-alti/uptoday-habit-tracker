import { describe, expect, it } from 'vitest';
import { SEED_TEMPLATES } from '@/data/seedTemplates';
import {
  filterTemplates,
  formatTemplateSpec,
  getContrastInk,
  templateToDraft,
} from '../templateHelpers';

describe('templateHelpers', () => {
  it('formats template mono specs cleanly matching Screen 12', () => {
    const deep = SEED_TEMPLATES.find((t) => t.id === 'deep-coding')!;
    const hydr = SEED_TEMPLATES.find((t) => t.id === 'hydration')!;
    const strength = SEED_TEMPLATES.find((t) => t.id === 'strength-training')!;
    const sugar = SEED_TEMPLATES.find((t) => t.id === 'zero-sugar')!;
    const social = SEED_TEMPLATES.find((t) => t.id === 'social-media-limit')!;

    expect(formatTemplateSpec(deep, 'en')).toBe('[TIMER · 45m]');
    expect(formatTemplateSpec(hydr, 'en')).toBe('[MEASURE · 2.5L]');
    expect(formatTemplateSpec(strength, 'en')).toBe('[EVERY 2D]');
    expect(formatTemplateSpec(sugar, 'en')).toBe('[QUIT · ABSTAIN]');
    expect(formatTemplateSpec(social, 'en')).toBe('[QUIT · MAX 30M]');
  });

  it('filters templates by popular, category, and bilingual search query', () => {
    const popular = filterTemplates(SEED_TEMPLATES, 'popular', '');
    expect(popular.length).toBeGreaterThanOrEqual(6);

    const searchTr = filterTemplates(SEED_TEMPLATES, 'popular', 'kodlama');
    expect(searchTr.some((t) => t.id === 'deep-coding')).toBe(true);

    const quit = filterTemplates(SEED_TEMPLATES, 'quit', '');
    expect(quit.every((t) => t.category === 'quit')).toBe(true);
  });

  it('maps templates into valid HabitDrafts and computes swatch ink contrast', () => {
    const hydr = SEED_TEMPLATES.find((t) => t.id === 'hydration')!;
    const draft = templateToDraft(hydr, 'tr', 'EMOJI', [
      { id: 'cat-health', name: 'Health', isSystem: true, sortOrder: 1 },
    ]);
    expect(draft.title).toBe('Su İçme');
    expect(draft.iconKind).toBe('EMOJI');
    expect(draft.iconValue).toBe('💧');
    expect(draft.categoryIds).toEqual(['cat-health']);

    expect(getContrastInk('#2EE59D')).toBe('#071911');
    expect(getContrastInk('#EFEFE9')).toBe('#071911');
    expect(getContrastInk('#C2410C')).toBe('#EFEFE9');
  });
});
