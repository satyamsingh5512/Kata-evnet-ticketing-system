import { EVENT_CATEGORIES, type EventCategory } from '../api/types';

export const categoryPluralLabels: Record<EventCategory, string> = {
  CONCERT: 'Concerts',
  CONFERENCE: 'Conferences',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
};

export const categoryLinks = EVENT_CATEGORIES.map((category) => ({
  category,
  label: categoryPluralLabels[category],
  href: `/events?category=${category}`,
}));
