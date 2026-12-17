// Shared shell for the plain content pages. Text in [square brackets] is a
// placeholder to fill in before launch; remove the `draft` prop once reviewed.
export function StaticPage({ title, draft = false, children }: { title: string; draft?: boolean; children: React.ReactNode }) {
  return (
    <div className="container-page max-w-3xl pt-10">
      <h1 className="display text-3xl md:text-4xl">{title}</h1>
      {draft && (
        <p className="label mt-4 inline-block bg-ink px-2 py-1 text-paper">Draft: to be completed and reviewed before launch</p>
      )}
      <div className="prose-page mt-6">{children}</div>
    </div>
  );
}
