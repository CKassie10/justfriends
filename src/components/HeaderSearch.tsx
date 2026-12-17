"use client";

import { useEffect, useRef, useState } from "react";

export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  return (
    <>
      <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink shadow-[6px_6px_0_0_rgba(0,0,0,0.12)] transition-transform hover:scale-110" aria-label="Search" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
      {open && (
        <form action="/products" method="get" role="search" className="absolute right-0 top-full mt-3 w-[min(420px,calc(100vw-32px))] border border-ink bg-paper" onSubmit={() => setOpen(false)}>
          <div className="flex gap-2 p-3">
            <label htmlFor="header-q" className="sr-only">
              Search products
            </label>
            <input
              ref={input}
              id="header-q"
              name="q"
              type="search"
              placeholder="Search products"
              className="field"
              maxLength={80}
              onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
            />
            <button className="btn-ink">Search</button>
          </div>
        </form>
      )}
    </>
  );
}
