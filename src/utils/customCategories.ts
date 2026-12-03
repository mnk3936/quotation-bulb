import { FIELD_LIMITS, FIXTURE_CATEGORIES } from '../types/studio';

const CUSTOM_CATEGORIES_STORAGE_KEY = 'lumina_custom_light_categories_v1';

/** Load user-created light categories from localStorage. */
export function getStoredCustomCategories(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_CATEGORIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim().slice(0, FIELD_LIMITS.category))
      .filter(Boolean);
  } catch {
    return [];
  }
}

/** Merge default categories with custom saved and in-use category names. */
export function mergeLightCategories(...groups: string[][]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const group of [FIXTURE_CATEGORIES, ...groups]) {
    for (const raw of group) {
      const clean = raw.trim().slice(0, FIELD_LIMITS.category);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

/** Save a new custom light category and return the normalized name (or existing match). */
export function saveCustomLightCategory(rawName: string): {
  category: string | null;
  isNew: boolean;
  categories: string[];
} {
  const cleaned = rawName.replace(/\s+/g, ' ').trim().slice(0, FIELD_LIMITS.category);
  const current = getStoredCustomCategories();
  if (!cleaned) {
    return {
      category: null,
      isNew: false,
      categories: mergeLightCategories(current),
    };
  }

  const allExisting = mergeLightCategories(current);
  const existing = allExisting.find(
    (item) => item.toLowerCase() === cleaned.toLowerCase()
  );
  if (existing) {
    return { category: existing, isNew: false, categories: allExisting };
  }

  const nextCustom = [...current, cleaned];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        CUSTOM_CATEGORIES_STORAGE_KEY,
        JSON.stringify(nextCustom)
      );
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  return {
    category: cleaned,
    isNew: true,
    categories: mergeLightCategories(nextCustom),
  };
}
