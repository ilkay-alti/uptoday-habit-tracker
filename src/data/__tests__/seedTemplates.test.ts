import { describe, expect, it } from 'vitest';
import { SEED_TEMPLATES } from '../seedTemplates';

describe('seedTemplates', () => {
  it('ships 100+ unique categorized bilingual habit templates', () => {
    expect(SEED_TEMPLATES.length).toBeGreaterThanOrEqual(100);
    const ids = new Set(SEED_TEMPLATES.map((t) => t.id));
    expect(ids.size).toBe(SEED_TEMPLATES.length);

    for (const tpl of SEED_TEMPLATES) {
      expect(tpl.titleEn.trim().length).toBeGreaterThan(0);
      expect(tpl.titleTr.trim().length).toBeGreaterThan(0);
      expect(tpl.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }

    expect(SEED_TEMPLATES.some((t) => t.trackingMode === 'BINARY')).toBe(true);
    expect(SEED_TEMPLATES.some((t) => t.trackingMode === 'COUNT')).toBe(true);
    expect(SEED_TEMPLATES.some((t) => t.trackingMode === 'MEASURE')).toBe(true);
    expect(SEED_TEMPLATES.some((t) => t.trackingMode === 'DURATION')).toBe(true);
    expect(SEED_TEMPLATES.some((t) => t.quitSubmode === 'ABSTAIN')).toBe(true);
    expect(SEED_TEMPLATES.some((t) => t.quitSubmode === 'MAX_LIMIT')).toBe(true);
    expect(SEED_TEMPLATES.some((t) => t.scheduleType === 'EVERY_X_DAYS')).toBe(true);
  });
});
