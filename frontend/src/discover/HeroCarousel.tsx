import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useReducedMotion } from '../lib/useReducedMotion';
import { type HeroSlide, placeholderImage } from './catalog';
import { LazyImage } from './LazyImage';

const AUTOPLAY_MS = 4_000;
const SCROLL_SETTLE_MS = 120;

interface HeroCarouselProps {
  slides: HeroSlide[];
  intervalMs?: number;
}

// The active index is the source of truth. Arrows, dots and autoplay change it and the track
// scrolls to match; a swipe scrolls the track and the index follows once the scroll settles.
export function HeroCarousel({ slides, intervalMs = AUTOPLAY_MS }: HeroCarouselProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isUserPaused, setIsUserPaused] = useState(prefersReducedMotion);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocusInside, setHasFocusInside] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLElement>(null);
  const slideCount = slides.length;
  const isPlaying = !isUserPaused && !isHovered && !hasFocusInside && slideCount > 1;

  useEffect(() => {
    if (prefersReducedMotion) setIsUserPaused(true);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => setActiveIndex((index) => (index + 1) % slideCount), intervalMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, intervalMs, isPlaying, slideCount]);

  useEffect(() => {
    const track = trackRef.current;
    const slide = track?.children[activeIndex] as HTMLElement | undefined;
    if (!track || !slide || typeof track.scrollTo !== 'function') return;
    const left = slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2;
    track.scrollTo({ left, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [activeIndex, prefersReducedMotion]);

  // After a swipe, pick the slide nearest the centre once the scroll has settled.
  const settleTimer = useRef<number | undefined>(undefined);
  function handleScroll() {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const track = trackRef.current;
      if (!track || track.clientWidth === 0) return;
      const centre = track.scrollLeft + track.clientWidth / 2;
      const nearest = [...track.children].reduce<{ index: number; distance: number }>(
        (best, child, index) => {
          const element = child as HTMLElement;
          const distance = Math.abs(element.offsetLeft + element.clientWidth / 2 - centre);
          return distance < best.distance ? { index, distance } : best;
        },
        { index: activeIndex, distance: Number.POSITIVE_INFINITY },
      );
      if (nearest.index !== activeIndex) setActiveIndex(nearest.index);
    }, SCROLL_SETTLE_MS);
  }

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  const goTo = (index: number) => setActiveIndex((index + slideCount) % slideCount);

  return (
    <section
      ref={regionRef}
      aria-label="Promotions"
      aria-roledescription="carousel"
      className="group/hero relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setHasFocusInside(true)}
      onBlur={(event) => {
        if (!regionRef.current?.contains(event.relatedTarget as Node | null)) setHasFocusInside(false);
      }}
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        aria-live={isPlaying ? 'off' : 'polite'}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-[5%] sm:gap-4 md:px-[8%]"
      >
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slideCount}`}
              inert={!isActive}
              className={`relative aspect-[16/9] w-[90%] shrink-0 snap-center overflow-hidden rounded-xl transition duration-500 sm:aspect-[21/8] md:w-[84%] ${
                isActive ? 'opacity-100' : 'scale-[0.97] opacity-60'
              }`}
            >
              <LazyImage
                src={placeholderImage(slide.imageSeed, 1240, 470)}
                alt=""
                className={isActive ? 'ken-burns' : ''}
              />
              <span aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-black/75 via-black/30 to-transparent" />
              <div className="absolute inset-y-0 left-0 flex max-w-lg flex-col justify-center gap-2 p-5 text-white sm:p-10">
                <h2 className="text-xl leading-tight font-bold sm:text-4xl">{slide.title}</h2>
                <p className="text-sm text-white/85 sm:text-lg">{slide.subtitle}</p>
                <Link
                  to={slide.href}
                  viewTransition
                  className="mt-2 inline-flex min-h-10 w-fit items-center rounded-lg bg-stamp px-4 text-sm font-semibold text-white transition hover:bg-stamp-dark"
                >
                  {slide.cta}
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {slideCount > 1 && (
        <>
          <HeroArrow direction={-1} onClick={() => goTo(activeIndex - 1)} />
          <HeroArrow direction={1} onClick={() => goTo(activeIndex + 1)} />
          <div className="mt-3 flex items-center justify-center gap-1">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => goTo(index)}
                className="flex h-8 w-6 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === activeIndex ? 'w-5 bg-accent' : 'w-2 bg-ink/25 hover:bg-ink/50'
                  }`}
                />
              </button>
            ))}
            <button
              type="button"
              aria-label={isUserPaused ? 'Play slideshow' : 'Pause slideshow'}
              onClick={() => setIsUserPaused((paused) => !paused)}
              className="ml-2 flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-black/5 hover:text-ink"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
                {isUserPaused ? <path d="M6 4l10 6-10 6V4Z" /> : <path d="M5 4h3v12H5zM12 4h3v12h-3z" />}
              </svg>
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function HeroArrow({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={direction === 1 ? 'Next slide' : 'Previous slide'}
      onClick={onClick}
      className={`absolute top-[calc(50%-1rem)] z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow-lg transition group-hover/hero:opacity-100 hover:scale-110 focus-visible:opacity-100 sm:flex ${
        direction === 1 ? 'right-[3%]' : 'left-[3%]'
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d={direction === 1 ? 'm7 4 6 6-6 6' : 'm13 4-6 6 6 6'} />
      </svg>
    </button>
  );
}
