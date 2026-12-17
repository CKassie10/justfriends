"use client";

// Last-resort page if the root layout itself fails, so it carries its own styles.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en-ZA">
      <body style={{ margin: 0, padding: 48, fontFamily: "system-ui, sans-serif", background: "#f5f3ee", color: "#0b0b0b" }}>
        <h1 style={{ textTransform: "uppercase" }}>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button type="button" onClick={reset} style={{ minHeight: 48, padding: "0 24px", background: "#0b0b0b", color: "#f5f3ee", border: 0, textTransform: "uppercase", fontWeight: 600, cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
