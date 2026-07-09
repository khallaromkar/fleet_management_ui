import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-surface-page px-4 text-ink-950">
      <section className="max-w-lg rounded-card border border-ink-100 bg-white p-6 text-center shadow-card">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-700">LetzRyd route guard</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold">Workspace route unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-ink-600">
          Choose the owner cockpit or driver workspace from the role selector to continue.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          Back to role selector
        </Link>
      </section>
    </main>
  );
}
