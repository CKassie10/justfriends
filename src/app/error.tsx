"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-page py-24">
      <p className="label text-mute">Error</p>
      <h1 className="display mt-2 text-3xl md:text-4xl">Something went wrong</h1>
      <p className="mt-4 text-mute">That is our fault, not yours. If you were paying, check your email before trying again so you are not charged twice.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn-ink" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Go home
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-mute">Reference: {error.digest}</p>}
    </div>
  );
}
