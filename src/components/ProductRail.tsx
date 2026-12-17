"use client";

import { useRef } from "react";

// Horizontal snap-scrolling row with prev/next buttons. Cards are rendered on the
// server and passed in as children, so no catalogue code reaches the browser.
export function ProductRail({ title, id, action, children }: { title: string; id: string; action?: React.ReactNode; children: React.ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section aria-labelledby={id} className="py-20 md:py-32">
      <div className="container-page mb-10 flex items-end justify-between gap-4 md:mb-16 md:px-12">
        <h2 id={id} className="display text-6xl md:text-8xl">
          {title}
        </h2>
        <div className="mb-2 flex items-center gap-3">
          {action}
          {[-1, 1].map((d) => (
            <button
              key={d}
              type="button"
              aria-label={d < 0 ? "Scroll back" : "Scroll forward"}
              onClick={() => scroll(d as 1 | -1)}
              className="hidden h-11 w-11 items-center justify-center border border-ink transition-colors hover:bg-ink hover:text-paper md:flex"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                {d < 0 ? <path d="M19 12H5m6-6-6 6 6 6" /> : <path d="M5 12h14m-6-6 6 6-6 6" />}
              </svg>
            </button>
          ))}
        </div>
      </div>
      <ul ref={track} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 md:scroll-px-12 md:gap-8 md:px-12">
        {children}
      </ul>
    </section>
  );
}
