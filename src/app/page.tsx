import Link from "next/link";
import { ArrowRight, BadgeCheck, CarFront, RotateCcw, ShieldCheck, Sparkles, UsersRound } from "lucide-react";

const roleCards = [
  {
    title: "Owner Cockpit",
    href: "/owner",
    icon: UsersRound,
    eyebrow: "Full fleet oversight",
    description: "Manage drivers, vehicles, trips, live movement, workshop activity, profitability, alerts, access, and insurance from one premium command surface.",
    points: ["Driver leaderboard and onboarding", "Fleet map, analytics, workshop queue", "Role-safe owner-only navigation"],
    accentClasses: "bg-service-drivers/10 text-service-drivers ring-service-drivers/20",
  },
  {
    title: "Driver Workspace",
    href: "/driver",
    icon: CarFront,
    eyebrow: "Field-ready tools",
    description: "A focused mobile-first workspace for assigned vehicle guidance, own trips, expense claims, repair reports, and the sample vehicle assistant.",
    points: ["Quick expense, trip, and repair actions", "Assigned vehicle status and FAQs", "No owner analytics or fleet-wide lists"],
    accentClasses: "bg-service-assistant/10 text-service-assistant ring-service-assistant/20",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-surface-page text-ink-950">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-white/80 bg-white/80 px-4 py-3 shadow-card backdrop-blur sm:px-5">
          <Link href="/" className="flex items-center gap-3 rounded-control focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-600 font-display text-lg font-black text-white shadow-glow">
              LR
            </span>
            <span>
              <span className="block font-display text-xl font-extrabold tracking-tight">LetzRyd</span>
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-ink-500">Fleet platform</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
              <BadgeCheck className="size-4" aria-hidden="true" />
              Workspace data
            </span>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 shadow-sm transition hover:border-brand-200 hover:text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              aria-label="Reset local workspace data"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset workspace data
            </button>
          </div>
        </header>

        <section className="grid flex-1 items-center gap-8 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:py-14">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface-inverse px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-white shadow-glow">
              <Sparkles className="size-4 text-brand-300" aria-hidden="true" />
              Role-separated fleet workspace
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-ink-950 md:text-6xl">
              Premium fleet operations, split by role.
            </h1>
            <p className="mt-5 text-base leading-8 text-ink-600 md:text-lg">
              Choose the LetzRyd owner cockpit for full fleet command, or enter the driver workspace for a field-safe experience scoped to the assigned vehicle and personal records.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {["Persistent workspace records", "Role-safe navigation", "Sample assistant"].map((item) => (
                <div key={item} className="rounded-card border border-ink-100 bg-white/80 p-4 text-sm font-bold text-ink-700 shadow-sm">
                  <ShieldCheck className="mb-3 size-5 text-brand-600" aria-hidden="true" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {roleCards.map((card) => {
              const Icon = card.icon;

              return (
                <Link
                  href={card.href}
                  key={card.href}
                  className="group flex min-h-[31rem] flex-col rounded-[2rem] border border-white/90 bg-white p-5 shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-glow focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 sm:p-6"
                >
                  <span className="flex items-center justify-between gap-4">
                    <span className={["grid size-14 place-items-center rounded-2xl ring-1", card.accentClasses].join(" ")} aria-hidden="true">
                      <Icon className="size-7" strokeWidth={2.2} />
                    </span>
                    <span className="rounded-full bg-ink-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">
                      {card.eyebrow}
                    </span>
                  </span>
                  <span className="mt-6 block font-display text-2xl font-extrabold text-ink-950 group-hover:text-brand-700">
                    {card.title}
                  </span>
                  <span className="mt-3 block text-sm leading-6 text-ink-600">{card.description}</span>
                  <span className="mt-6 block space-y-3">
                    {card.points.map((point) => (
                      <span key={point} className="flex gap-3 text-sm font-semibold text-ink-700">
                        <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700" aria-hidden="true">
                          ✓
                        </span>
                        {point}
                      </span>
                    ))}
                  </span>
                  <span className="mt-auto inline-flex items-center pt-8 text-sm font-extrabold text-brand-700">
                    Enter {card.title}
                    <ArrowRight className="ml-2 size-4 transition group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
