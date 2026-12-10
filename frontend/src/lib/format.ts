import type { EventCategory } from '../api/types';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export function formatPrice(priceInCents: number): string {
  // Drop ".00" for whole rupee amounts, which is how prices are usually printed on tickets.
  return rupees.format(priceInCents / 100).replace(/\.00$/, '');
}

export function formatSeatsLeft(seats: number): string {
  return seats === 1 ? '1 seat left' : `${seats} seats left`;
}

const categoryLabels: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
};

export function formatCategory(category: EventCategory): string {
  return categoryLabels[category];
}

export interface StubDate {
  month: string;
  day: string;
  weekday: string;
  time: string;
}

export function toStubDate(isoDate: string): StubDate {
  const date = new Date(isoDate);
  return {
    month: date.toLocaleDateString('en-IN', { month: 'short' }),
    day: date.toLocaleDateString('en-IN', { day: 'numeric' }),
    weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
    time: date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
  };
}

export function formatDateTime(isoDate: string): string {
  return new Date(isoDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}
