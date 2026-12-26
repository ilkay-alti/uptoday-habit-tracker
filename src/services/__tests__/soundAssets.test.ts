import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SOUND_PACK_CATALOG } from '@/catalog/shopItems';
import { ALL_FEEDBACK_EVENTS } from '../feedback';

describe('bundled sound assets integrity', () => {
  it('provides a valid RIFF/WAVE file for every sound pack and feedback event', () => {
    const soundsRoot = path.resolve(import.meta.dirname, '../../../assets/sounds');

    for (const pack of SOUND_PACK_CATALOG) {
      for (const event of ALL_FEEDBACK_EVENTS) {
        const filePath = path.join(soundsRoot, pack.id, `${event}.wav`);
        expect(fs.existsSync(filePath), `Missing wav: ${filePath}`).toBe(true);

        const header = fs.readFileSync(filePath).subarray(0, 12);
        expect(header.subarray(0, 4).toString('ascii')).toBe('RIFF');
        expect(header.subarray(8, 12).toString('ascii')).toBe('WAVE');
      }
    }
  });
});
