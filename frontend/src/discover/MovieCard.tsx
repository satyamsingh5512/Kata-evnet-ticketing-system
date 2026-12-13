import { useId } from 'react';
import { Link } from 'react-router';
import { formatVotes, type Movie, placeholderImage } from './catalog';
import { LazyImage } from './LazyImage';

export function MovieCard({ movie, tone = 'light' }: { movie: Movie; tone?: 'light' | 'dark' }) {
  const headingId = useId();
  const isDark = tone === 'dark';

  return (
    <article aria-labelledby={headingId} className="group relative">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:scale-[1.02] group-hover:shadow-xl">
        <LazyImage
          src={placeholderImage(movie.id, 400, 600)}
          alt={`Poster for ${movie.title}`}
          className="transition-transform duration-700 group-hover:scale-105"
        />
        {movie.isPremiere && (
          <span className="absolute top-2 left-2 rounded bg-accent px-2 py-0.5 text-xs font-semibold text-white">PREMIERE</span>
        )}
        <p className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/85 px-2.5 py-1.5 text-sm text-white">
          <span aria-hidden="true" className="text-accent">★</span>
          <span className="font-medium">{movie.rating.toFixed(1)}/10</span>
          <span className="ml-auto text-xs text-white/80">{formatVotes(movie.votes)}</span>
        </p>
      </div>
      <h3 id={headingId} className={`mt-2 line-clamp-2 leading-snug font-semibold ${isDark ? 'text-white' : ''}`}>
        <Link to={`/movies/${movie.id}`} viewTransition className="after:absolute after:inset-0 after:content-['']">
          {movie.title}
        </Link>
      </h3>
      <p className={`text-sm ${isDark ? 'text-white/70' : 'text-ink-muted'}`}>{movie.genres.join('/')}</p>
    </article>
  );
}
