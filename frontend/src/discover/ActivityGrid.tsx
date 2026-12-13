import { useId } from 'react';
import { Link } from 'react-router';
import { type Activity, placeholderImage } from './catalog';
import { LazyImage } from './LazyImage';

export function ActivityGrid({ activities }: { activities: Activity[] }) {
  const headingId = useId();

  return (
    <section id="activities" aria-labelledby={headingId} className="reveal scroll-mt-32">
      <h2 id={headingId} className="mb-3 text-xl font-bold sm:text-2xl">
        Explore Fun Activities
      </h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {activities.map((activity) => (
          <li key={activity.id}>
            <Link
              to={`/activities/${activity.id}`}
              viewTransition
              className="group relative block aspect-square overflow-hidden rounded-2xl shadow-sm transition duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-xl"
            >
              <LazyImage
                src={placeholderImage(activity.imageSeed, 400, 400)}
                alt=""
                className="transition-transform duration-700 group-hover:scale-110"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/75 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-3 text-base font-semibold text-white">{activity.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PromoBanner({ city }: { city: string }) {
  return (
    <section id="stream" aria-label="Box Office Stream" className="reveal scroll-mt-32">
      <Link
        to="/stream"
        viewTransition
        className="group relative flex min-h-28 items-center overflow-hidden rounded-xl bg-night px-6 py-5 text-white shadow-sm transition hover:shadow-xl sm:min-h-32 sm:px-10"
      >
        <span aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-accent/90 via-fuchsia-700/70 to-night" />
        <span aria-hidden="true" className="absolute -right-10 -bottom-16 h-56 w-56 rounded-full border-[24px] border-white/10 transition-transform duration-700 group-hover:scale-110" />
        <span className="relative">
          <span className="block text-xs font-semibold tracking-widest text-white/80">BOX OFFICE STREAM</span>
          <span className="mt-1 block text-xl font-bold sm:text-2xl">Premieres at home, every Friday</span>
          <span className="mt-1 block text-sm text-white/80">New releases to rent or buy in {city}. Watch on any screen.</span>
        </span>
      </Link>
    </section>
  );
}
