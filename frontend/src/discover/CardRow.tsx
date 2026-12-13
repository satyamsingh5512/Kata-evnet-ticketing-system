import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';
import { useReducedMotion } from '../lib/useReducedMotion';

// 2 cards plus a peek on phones, 3-4 on tablets, 5-6 on desktop.
export const ROW_CARD_WIDTH = 'w-[42%] sm:w-[30%] md:w-[23%] lg:w-[18.6%] xl:w-[15.8%]';

interface CardRowProps {
  title: string;
  seeAllHref?: string;
  tone?: 'light' | 'dark';
  children: ReactNode;
}

export function CardRow({ title, seeAllHref, tone = 'light', children }: CardRowProps) {
  const headingId = useId();
  const trackRef = useRef<HTMLUListElement>(null);
  const prefersReducedMotion = useReducedMotion();
  useWheelToHorizontal(trackRef);
  const dragHandlers = useMouseDragScroll(trackRef);

  function scrollByPage(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(track.clientWidth * 0.85, 240);
    track.scrollBy({ left: direction * distance, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  const isDark = tone === 'dark';
  return (
    <section aria-labelledby={headingId} className="reveal group/row relative">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id={headingId} className={`text-xl font-bold sm:text-2xl ${isDark ? 'text-white' : ''}`}>
          {title}
        </h2>
        {seeAllHref && (
          <Link to={seeAllHref} viewTransition className="shrink-0 text-sm font-medium text-accent hover:underline">
            See All <span aria-hidden="true">›</span>
          </Link>
        )}
      </div>
      <div className="relative">
        <RowArrow title={title} direction={-1} onClick={() => scrollByPage(-1)} />
        <ul
          ref={trackRef}
          {...dragHandlers}
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-3 sm:mx-0 sm:scroll-px-0 sm:px-0"
        >
          {children}
        </ul>
        <RowArrow title={title} direction={1} onClick={() => scrollByPage(1)} />
      </div>
    </section>
  );
}

export function CardRowItem({ children }: { children: ReactNode }) {
  return <li className={`shrink-0 snap-start ${ROW_CARD_WIDTH}`}>{children}</li>;
}

function RowArrow({ title, direction, onClick }: { title: string; direction: 1 | -1; onClick: () => void }) {
  const side = direction === 1 ? 'right' : 'left';
  return (
    <button
      type="button"
      aria-label={`Scroll ${title} ${side}`}
      onClick={onClick}
      className={`absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink opacity-0 shadow-lg transition group-hover/row:opacity-100 hover:scale-110 focus-visible:opacity-100 sm:flex ${
        direction === 1 ? '-right-4' : '-left-4'
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d={direction === 1 ? 'm7 4 6 6-6 6' : 'm13 4-6 6 6 6'} />
      </svg>
    </button>
  );
}

// A plain mouse wheel only scrolls vertically. Inside a row it moves the row sideways instead, and
// hands back to the page once the row reaches either end so the page never feels stuck.
function useWheelToHorizontal(trackRef: React.RefObject<HTMLUListElement | null>) {
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    function handleWheel(event: WheelEvent) {
      if (!track || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      const isAtStart = track.scrollLeft <= 0 && event.deltaY < 0;
      const isAtEnd = track.scrollLeft >= maxScroll - 1 && event.deltaY > 0;
      if (maxScroll <= 0 || isAtStart || isAtEnd) return;
      event.preventDefault();
      track.scrollLeft += event.deltaY;
    }

    track.addEventListener('wheel', handleWheel, { passive: false });
    return () => track.removeEventListener('wheel', handleWheel);
  }, [trackRef]);
}

// Touch already scrolls natively. This adds click-and-drag for a mouse, and swallows the click that
// ends a drag so dragging over a card does not open it.
function useMouseDragScroll(trackRef: React.RefObject<HTMLUListElement | null>) {
  const drag = useRef({ isDown: false, startX: 0, startScroll: 0, hasMoved: false });

  return {
    onPointerDown(event: React.PointerEvent<HTMLUListElement>) {
      if (event.pointerType !== 'mouse' || !trackRef.current) return;
      drag.current = { isDown: true, startX: event.clientX, startScroll: trackRef.current.scrollLeft, hasMoved: false };
    },
    onPointerMove(event: React.PointerEvent<HTMLUListElement>) {
      const track = trackRef.current;
      if (!drag.current.isDown || !track) return;
      const distance = event.clientX - drag.current.startX;
      if (Math.abs(distance) > 5) {
        drag.current.hasMoved = true;
        track.style.scrollSnapType = 'none';
      }
      track.scrollLeft = drag.current.startScroll - distance;
    },
    onPointerUp() {
      drag.current.isDown = false;
      if (trackRef.current) trackRef.current.style.scrollSnapType = '';
    },
    onPointerLeave() {
      drag.current.isDown = false;
      if (trackRef.current) trackRef.current.style.scrollSnapType = '';
    },
    onClickCapture(event: React.MouseEvent) {
      if (!drag.current.hasMoved) return;
      event.preventDefault();
      event.stopPropagation();
      drag.current.hasMoved = false;
    },
  };
}
