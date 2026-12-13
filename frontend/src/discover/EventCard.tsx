import { useId } from 'react';
import { Link } from 'react-router';
import { type DiscoverEvent, formatPriceFrom, type LiveCategory, placeholderImage } from './catalog';
import { LazyImage } from './LazyImage';

const dateBadge = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export function formatDateBadge(isoDate: string): string {
  // "Sat, 19 Dec": en-IN puts a comma after the weekday and none between day and month.
  return dateBadge.format(new Date(`${isoDate}T00:00:00Z`));
}

// A themed mock event (comedy, outdoor, sports): photo with a date badge, title, venue and price.
export function EventCard({ event }: { event: DiscoverEvent }) {
  const headingId = useId();

  return (
    <article aria-labelledby={headingId} className="group relative">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:scale-[1.02] group-hover:shadow-xl">
        <LazyImage src={placeholderImage(event.id, 400, 600)} alt="" className="transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute inset-x-0 bottom-0 bg-black/85 px-2.5 py-1.5 text-sm font-medium text-white">
          {formatDateBadge(event.date)}
        </span>
      </div>
      <h3 id={headingId} className="mt-2 line-clamp-2 leading-snug font-semibold">
        <Link to={`/experiences/${event.id}`} viewTransition className="after:absolute after:inset-0 after:content-['']">
          {event.title}
        </Link>
      </h3>
      <p className="text-sm text-ink-muted">{event.venue}</p>
      <p className="text-sm text-ink-muted">{formatPriceFrom(event.priceFrom)}</p>
    </article>
  );
}

export function LiveCategoryCard({ category }: { category: LiveCategory }) {
  return (
    <Link
      to={category.href}
      viewTransition
      className="group relative block aspect-[4/5] overflow-hidden rounded-xl shadow-sm transition duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-xl"
    >
      <LazyImage src={placeholderImage(category.imageSeed, 400, 500)} alt="" className="transition-transform duration-700 group-hover:scale-110" />
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 p-3 text-white">
        <span className="block text-lg leading-tight font-bold">{category.label}</span>
        <span className="text-xs text-white/80">{category.count}</span>
      </span>
    </Link>
  );
}
