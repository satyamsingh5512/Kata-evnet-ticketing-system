import type { EventCategory } from '../api/types';

// CC0 photos from StockSnap, bundled in public/images/events (credits in CREDITS.md there).
const PHOTOS_PER_CATEGORY = 3;

export function categoryImage(category: EventCategory, variant = 1): string {
  return `/images/events/${category.toLowerCase()}-${variant}.jpg`;
}

// The same event always gets the same photo, so tiles do not shuffle between renders.
export function eventImage(event: { id: string; category: EventCategory }): string {
  let hash = 0;
  for (const character of event.id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return categoryImage(event.category, (hash % PHOTOS_PER_CATEGORY) + 1);
}
