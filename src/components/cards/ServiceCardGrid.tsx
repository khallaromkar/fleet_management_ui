import Link from "next/link";
import type { ServiceCard } from "@/lib/navigation";
import { serviceToneClasses } from "@/lib/navigation";
import { ResponsiveGrid, StatusBadge } from "@/components/ui/primitives";

interface ServiceCardGridProps {
  cards: ServiceCard[];
  columns?: 2 | 3 | 4;
}

export function ServiceCardGrid({ cards, columns = 4 }: ServiceCardGridProps) {
  return (
    <ResponsiveGrid columns={columns}>
      {cards.map((card) => {
        const Icon = card.icon;
        const tone = serviceToneClasses[card.color];

        return (
          <Link
            key={card.href}
            href={card.href}
            className="group flex min-h-56 flex-col rounded-card border border-ink-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            <span className="sr-only">Requirements: {card.requirements.join(", ")}</span>
            <span className="flex items-start justify-between gap-3">
              <span className={["grid size-12 place-items-center rounded-2xl ring-1", tone.bg, tone.text, tone.ring].join(" ")} aria-hidden="true">
                <Icon className="size-6" strokeWidth={2.2} />
              </span>
              {card.metric ? <StatusBadge tone="brand">{card.metric}</StatusBadge> : null}
            </span>
            <span className="mt-5 block font-display text-lg font-bold text-ink-950 group-hover:text-brand-700">
              {card.title}
            </span>
            <span className="mt-2 block flex-1 text-sm leading-6 text-ink-600">{card.description}</span>
            <span className="mt-5 inline-flex items-center text-sm font-bold text-brand-700">
              Open workspace
              <span aria-hidden="true" className="ml-2 transition group-hover:translate-x-1">→</span>
            </span>
          </Link>
        );
      })}
    </ResponsiveGrid>
  );
}
