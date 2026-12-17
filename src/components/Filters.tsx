"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Option = { value: string; label: string };

export function Filters({ collections, sizes, colours }: { collections: Option[]; sizes: string[]; colours: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Filter state lives in the URL, so a filtered listing can be shared or bookmarked.
  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("show");
    router.replace(`${pathname}?${next}`, { scroll: false });
  }

  const select = (key: string, label: string, options: Option[], all: string) => (
    <label className="flex shrink-0 items-center gap-2">
      <span className="label text-mute">{label}</span>
      <select className="min-h-11 border border-ink bg-white px-2 text-sm" value={params.get(key) ?? ""} onChange={(e) => set(key, e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  const active = ["collection", "size", "colour", "q"].some((k) => params.get(k));

  return (
    <div className="flex items-center gap-4 overflow-x-auto py-3">
      {select("collection", "Collection", collections, "All")}
      {select("size", "Size", sizes.map((s) => ({ value: s, label: s })), "All")}
      {select("colour", "Colour", colours.map((c) => ({ value: c, label: c })), "All")}
      {select(
        "sort",
        "Sort",
        [
          { value: "price-asc", label: "Price, low to high" },
          { value: "price-desc", label: "Price, high to low" },
        ],
        "Newest",
      )}
      {active && (
        <button type="button" className="min-h-11 shrink-0 text-sm underline underline-offset-4" onClick={() => router.replace(pathname, { scroll: false })}>
          Clear filters
        </button>
      )}
    </div>
  );
}
