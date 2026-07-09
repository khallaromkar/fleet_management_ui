import type { ReactNode } from "react";
import type { WorkspaceRole } from "@/lib/navigation";

interface WorkspaceHeaderProps {
  role: WorkspaceRole;
  title: string;
  description?: string;
  actions?: ReactNode;
  badge?: string;
}

export function WorkspaceHeader({ role, title, description, actions, badge }: WorkspaceHeaderProps) {
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date("2026-07-08T09:00:00+05:30"));
  const productBadge = badge && !/^(REQ|ADR|NFR|Data Architecture)/.test(badge) ? badge : role === "owner" ? "Owner cockpit" : "Driver workspace";

  return (
    <header className="mb-6 rounded-card border border-ink-100 bg-white p-4 shadow-card sm:p-5 lg:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
              {productBadge}
            </span>
            <span className="rounded-full border border-ink-200 bg-ink-50 px-3 py-1 text-xs font-bold text-ink-600">
              {dateLabel} · workspace data
            </span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
            {title}
          </h1>
          {description ? <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-600 md:text-base">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2" aria-label="Page actions">{actions}</div> : null}
      </div>
    </header>
  );
}
