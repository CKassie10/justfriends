import Link from "next/link";
import { CartButton } from "./CartButton";
import { HeaderSearch } from "./HeaderSearch";
import { MobileMenu } from "./MobileMenu";

export const NAV = [
  { href: "/products", label: "Shop all" },
  { href: "/products?collection=tees", label: "Tees" },
  { href: "/products?collection=hoodies", label: "Hoodies" },
  { href: "/products?collection=durban", label: "Durban" },
  { href: "/products?collection=culture", label: "Culture" },
];

// Fixed header in two layers:
// 1. Logo + horizontal nav (lined up with the buttons on the right), drawn white with mix-blend-difference so it reads black on
//    light backgrounds and white on dark ones. The layer spans the page width, so it is
//    pointer-events-none and only the links themselves take clicks.
// 2. Search, cart and (on phones) the menu button: solid white circles, not blended.
// Pages start below it via padding on <main> (see layout.tsx).
export function Header() {
  return (
    <header>
      <div className="pointer-events-none fixed left-0 top-0 z-40 flex w-full items-start justify-between px-4 py-5 text-white mix-blend-difference md:px-12 md:py-10">
        {/* Logo from "just friends clothing.pdf" (light version; the blend turns it black on light pages). */}
        <Link href="/" className="pointer-events-auto block" aria-label="Just Friends, home">
          <img src="/brand/logo-mark-light.svg" alt="" width={96} height={56} className="h-12 w-auto md:h-16" />
        </Link>

        <nav aria-label="Main" className="hidden md:mr-32 md:mt-2.5 md:block">
          <ul className="flex items-center gap-6 lg:gap-10">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="strike-hover pointer-events-auto flex min-h-6 items-center text-xs font-medium uppercase tracking-widest">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="fixed right-4 top-5 z-50 flex items-center gap-2 md:right-10 md:top-10">
        <HeaderSearch />
        <CartButton />
        <MobileMenu links={NAV} />
      </div>
    </header>
  );
}
