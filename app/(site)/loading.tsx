// Shown while a page's data or code is loading.
export default function Loading() {
  return (
    <main id="main-content" aria-busy="true" className="mx-auto w-full max-w-[1080px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <p className="sr-only" role="status">
        Loading…
      </p>
      <div className="animate-pulse space-y-5" aria-hidden="true">
        <div className="h-4 w-48 rounded bg-muted" />
        <div className="h-9 w-2/3 rounded bg-muted" />
        <div className="h-5 w-full max-w-2xl rounded bg-muted" />
        <div className="h-5 w-5/6 max-w-xl rounded bg-muted" />
        <div className="mt-8 h-48 w-full rounded-[var(--radius-lg)] bg-muted" />
        <div className="h-48 w-full rounded-[var(--radius-lg)] bg-muted" />
      </div>
    </main>
  );
}
