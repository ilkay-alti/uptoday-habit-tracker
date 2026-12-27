import { getDb } from '@/data/db';
import type { Category } from '@/data/types';
import { generateId } from './id';

interface CategoryRow {
  id: string;
  name: string;
  is_system: number;
  sort_order: number;
}

export const CategoryRepo = {
  async list(): Promise<Category[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<CategoryRow>(
      'SELECT * FROM categories ORDER BY sort_order ASC, name ASC'
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      isSystem: r.is_system === 1,
      sortOrder: r.sort_order,
    }));
  },

  async create(name: string): Promise<Category> {
    const db = await getDb();
    const trimmed = name.trim();
    const existing = await db.getFirstAsync<CategoryRow>(
      'SELECT * FROM categories WHERE LOWER(name) = LOWER(?)',
      [trimmed]
    );
    if (existing) {
      return {
        id: existing.id,
        name: existing.name,
        isSystem: existing.is_system === 1,
        sortOrder: existing.sort_order,
      };
    }
    const maxRow = await db.getFirstAsync<{ m: number | null }>(
      'SELECT MAX(sort_order) as m FROM categories'
    );
    const id = generateId();
    const sortOrder = (maxRow?.m ?? 0) + 1;
    await db.runAsync(
      'INSERT INTO categories (id, name, is_system, sort_order) VALUES (?, ?, 0, ?)',
      [id, trimmed, sortOrder]
    );
    return { id, name: trimmed, isSystem: false, sortOrder };
  },

  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM categories WHERE id = ? AND is_system = 0', [id]);
  },
};
