export type TagCategory = 'Work & Structure' | 'Materials' | 'Labor & Services' | 'Custom';

export interface RecommendedTag {
  name: string;
  color: string;
  category: Exclude<TagCategory, 'Custom'>;
}

export interface RecommendedPhase {
  name: string;
  sort_order: number;
}

export const RECOMMENDED_PHASES: RecommendedPhase[] = [
  { name: 'Foundation', sort_order: 1 },
  { name: 'Ground Floor', sort_order: 2 },
  { name: 'First Floor', sort_order: 3 },
  { name: 'Terrace & Roofing', sort_order: 4 },
  { name: 'Plumbing & Electrical', sort_order: 5 },
  { name: 'Finishing & Interiors', sort_order: 6 },
  { name: 'Boundary & Exterior', sort_order: 7 },
];

export const RECOMMENDED_TAGS: RecommendedTag[] = [
  // Work & Structure
  { name: 'Pile Drilling', color: '#0f766e', category: 'Work & Structure' },
  { name: 'Borewell / Well Digging', color: '#0369a1', category: 'Work & Structure' },
  { name: 'Excavation', color: '#854d0e', category: 'Work & Structure' },
  { name: 'Pillars / Columns', color: '#4338ca', category: 'Work & Structure' },
  { name: 'Roofing / Slab', color: '#6d28d9', category: 'Work & Structure' },
  { name: 'Masonry / Walls', color: '#b91c1c', category: 'Work & Structure' },
  { name: 'Plastering', color: '#c2410c', category: 'Work & Structure' },
  { name: 'Waterproofing', color: '#0e7490', category: 'Work & Structure' },
  { name: 'Flooring & Tiles', color: '#047857', category: 'Work & Structure' },
  { name: 'Painting', color: '#be185d', category: 'Work & Structure' },

  // Materials
  { name: 'Cement', color: '#0f766e', category: 'Materials' },
  { name: 'Steel', color: '#334155', category: 'Materials' },
  { name: 'Sand', color: '#b45309', category: 'Materials' },
  { name: 'Aggregate', color: '#475569', category: 'Materials' },
  { name: 'Stone', color: '#1d4ed8', category: 'Materials' },
  { name: 'Bricks', color: '#b91c1c', category: 'Materials' },
  { name: 'Plumbing', color: '#0e7490', category: 'Materials' },
  { name: 'Electrical', color: '#ca8a04', category: 'Materials' },
  { name: 'Hardware', color: '#6d28d9', category: 'Materials' },
  { name: 'Wood & Doors', color: '#9a3412', category: 'Materials' },

  // Labor & Services
  { name: 'Labor', color: '#1d4ed8', category: 'Labor & Services' },
  { name: 'Mason', color: '#4338ca', category: 'Labor & Services' },
  { name: 'Contractor', color: '#0f766e', category: 'Labor & Services' },
  { name: 'Transport', color: '#0369a1', category: 'Labor & Services' },
  { name: 'Equipment / Rent', color: '#475569', category: 'Labor & Services' },
  { name: 'Misc', color: '#64748b', category: 'Labor & Services' },
];

const TAG_CATEGORY_ALIASES: Record<string, Exclude<TagCategory, 'Custom'>> = {
  // Work & Structure
  'pile drilling': 'Work & Structure',
  'borewell / well digging': 'Work & Structure',
  'borewell': 'Work & Structure',
  'well digging': 'Work & Structure',
  'excavation': 'Work & Structure',
  'pillars / columns': 'Work & Structure',
  'pillar': 'Work & Structure',
  'pillars': 'Work & Structure',
  'roofing / slab': 'Work & Structure',
  'roofing': 'Work & Structure',
  'slab': 'Work & Structure',
  'masonry / walls': 'Work & Structure',
  'wall & masonry': 'Work & Structure',
  'masonry': 'Work & Structure',
  'plastering': 'Work & Structure',
  'waterproofing': 'Work & Structure',
  'flooring & tiles': 'Work & Structure',
  'tiles': 'Work & Structure',
  'painting': 'Work & Structure',

  // Materials
  'cement': 'Materials',
  'steel': 'Materials',
  'sand': 'Materials',
  'aggregate': 'Materials',
  'stone': 'Materials',
  'bricks': 'Materials',
  'plumbing': 'Materials',
  'electrical': 'Materials',
  'hardware': 'Materials',
  'wood & doors': 'Materials',
  'granite': 'Materials',

  // Labor & Services
  'labor': 'Labor & Services',
  'mason': 'Labor & Services',
  'contractor': 'Labor & Services',
  'transport': 'Labor & Services',
  'equipment / rent': 'Labor & Services',
  'misc': 'Labor & Services',
};

export const TAG_CATEGORY_ORDER: TagCategory[] = [
  'Work & Structure',
  'Materials',
  'Labor & Services',
  'Custom',
];

export function getTagCategory(tagName: string): TagCategory {
  const normalized = tagName.trim().toLowerCase();
  return TAG_CATEGORY_ALIASES[normalized] ?? 'Custom';
}

export function groupTagsByCategory<T extends { name: string }>(
  tags: T[]
): { category: TagCategory; items: T[] }[] {
  const buckets = new Map<TagCategory, T[]>();
  for (const cat of TAG_CATEGORY_ORDER) {
    buckets.set(cat, []);
  }
  for (const tag of tags) {
    const cat = getTagCategory(tag.name);
    buckets.get(cat)!.push(tag);
  }
  return TAG_CATEGORY_ORDER
    .map((category) => ({ category, items: buckets.get(category)! }))
    .filter((group) => group.items.length > 0);
}
