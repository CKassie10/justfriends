import Link from "next/link";

// Services and trading hours from "just friends clothing.pdf".
const SERVICES = ["Custom clothing", "Embroidery", "Heat press printing", "DTF printing", "Local brands"];

const HOURS = [
  { days: "Mon – Fri", time: "9am – 5pm" },
  { days: "Saturday", time: "9am – 4pm" },
  { days: "Sunday", time: "9am – 3pm" },
];

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/products", label: "Shop all" },
      { href: "/products?collection=tees", label: "Tees" },
      { href: "/products?collection=hoodies", label: "Hoodies" },
      { href: "/products?collection=wild", label: "Wild" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/order-lookup", label: "Find my order" },
      { href: "/size-guide", label: "Size guide" },
      { href: "/returns", label: "Delivery and returns" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy notice" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

const heading = "mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/60";

export function Footer() {
  return (
    <footer className="on-ink mt-24 overflow-hidden bg-ink pt-20 text-paper md:pt-28">
      <div className="container-page grid gap-12 md:grid-cols-12 md:px-12">
        <div className="md:col-span-4">
          <img src="/brand/logo-light.svg" alt="Just Friends, clothing & more" width={260} height={194} className="h-auto w-[200px] md:w-[240px]" />
          <ul className="mt-8 space-y-1 text-sm uppercase tracking-[0.1em] text-paper/80">
            {SERVICES.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <Link href="/contact" className="mt-6 inline-flex min-h-11 items-center border-b-2 border-paper text-xs font-bold uppercase tracking-[0.2em] hover:border-red-400 hover:text-red-400">
            Custom order? Get in touch
          </Link>
        </div>

        <div className="md:col-span-3">
          <h2 className={heading}>Trading hours</h2>
          <dl className="space-y-3">
            {HOURS.map((h) => (
              <div key={h.days} className="flex justify-between gap-6 border-b border-paper/15 pb-3 text-sm uppercase tracking-[0.1em]">
                <dt>{h.days}</dt>
                <dd className="font-mono text-paper/80">{h.time}</dd>
              </div>
            ))}
          </dl>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="md:col-span-2 md:first-of-type:col-start-9">
            <h2 className={heading}>{col.title}</h2>
            <ul>
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="strike-hover flex min-h-11 items-center text-xs font-medium uppercase tracking-[0.15em]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="container-page mt-16 flex flex-wrap justify-between gap-2 border-t border-paper/15 pt-6 font-mono text-[10px] uppercase text-paper/60 md:px-12">
        <span>© {new Date().getFullYear()} Just Friends. Durban, South Africa</span>
        <span>Prices in ZAR, VAT included</span>
      </div>

      <img src="/brand/logo-mark-light.svg" alt="" aria-hidden width={1600} height={936} loading="lazy" className="mx-auto mt-16 block h-auto w-[90vw] max-w-[1600px] select-none opacity-[0.06] md:mt-24" />
    </footer>
  );
}
