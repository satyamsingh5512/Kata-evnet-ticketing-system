import { EVENT_CATEGORIES, type EventCategory } from '../api/types';

// Values exactly as typed in the filter form. Prices are in rupees, dates are yyyy-mm-dd.
export interface EventFilters {
  name: string;
  category: EventCategory | '';
  venue: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

export const emptyFilters: EventFilters = {
  name: '',
  category: '',
  venue: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

export function hasActiveFilters(filters: EventFilters): boolean {
  return Object.values(filters).some((value) => value !== '');
}

// Links such as category tiles and the header search open the events list with `name` and `category`.
export function filtersFromUrl(params: URLSearchParams): EventFilters {
  const category = params.get('category') ?? '';
  return {
    ...emptyFilters,
    name: params.get('name') ?? '',
    category: isEventCategory(category) ? category : '',
  };
}

function isEventCategory(value: string): value is EventCategory {
  return (EVENT_CATEGORIES as readonly string[]).includes(value);
}

export function toSearchParams(filters: EventFilters, page: number, pageSize?: number): URLSearchParams {
  const params = new URLSearchParams({ page: String(page) });
  if (pageSize !== undefined) params.set('pageSize', String(pageSize));
  const setIfPresent = (key: string, value: string) => {
    if (value.trim()) params.set(key, value.trim());
  };

  setIfPresent('name', filters.name);
  setIfPresent('category', filters.category);
  setIfPresent('venue', filters.venue);
  // Date inputs give a calendar day; the range covers the whole of each day in local time.
  if (filters.from) params.set('from', new Date(`${filters.from}T00:00:00`).toISOString());
  if (filters.to) params.set('to', new Date(`${filters.to}T23:59:59.999`).toISOString());
  if (filters.minPrice) params.set('minPriceInCents', String(rupeesToPaise(filters.minPrice)));
  if (filters.maxPrice) params.set('maxPriceInCents', String(rupeesToPaise(filters.maxPrice)));
  return params;
}

function rupeesToPaise(rupees: string): number {
  return Math.round(Number(rupees) * 100);
}
