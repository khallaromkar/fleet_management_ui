import Link from "next/link";
import type { ReactNode } from "react";
import type { NavigationItem, WorkspaceRole } from "@/lib/navigation";
import { RoleAwareNavigation } from "./RoleAwareNavigation";

interface AppShellProps {
  role: WorkspaceRole;
  navigation: NavigationItem[];
  activePath: string;
  children: ReactNode;
}

export function AppShell({ role, navigation, activePath, children }: AppShellProps) {
  const roleLabel = role === "owner" ? "Fleet Owner" : "Driver";
  const roleBadge = role === "owner" ? "Owner cockpit" : "Driver workspace";

  return (
    <div className="min-h-screen bg-surface-page text-ink-950">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col lg:flex-row">
        <aside className="hidden w-80 shrink-0 border-r border-ink-100 bg-white/78 px-5 py-6 shadow-card backdrop-blur lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          <Link href="/" className="flex items-center gap-3 rounded-control px-2 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-600 font-display text-lg font-black text-white shadow-glow">
              LR
            </span>
            <span>
              <span className="block font-display text-xl font-extrabold tracking-tight text-ink-950">LetzRyd</span>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-500">{roleBadge}</span>
            </span>
          </Link>

          <div className="mt-8 rounded-card border border-brand-100 bg-brand-50/70 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-700">Current role</p>
            <p className="mt-2 font-display text-2xl font-extrabold text-ink-950">{roleLabel}</p>
            <p className="mt-2 text-sm leading-6 text-ink-600">
              Route-scoped navigation keeps owner oversight and driver field tools separated.
            </p>
          </div>

          <div className="mt-6 flex-1 overflow-y-auto pr-1">
            <RoleAwareNavigation role={role} items={navigation} activePath={activePath} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-0">
          <header className="sticky top-0 z-30 border-b border-ink-100 bg-surface-page/88 px-4 py-3 backdrop-blur sm:px-6 lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-2 rounded-control focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
                <span className="grid size-10 place-items-center rounded-2xl bg-brand-600 font-display text-base font-black text-white">
                  LR
                </span>
                <span>
                  <span className="block font-display text-base font-extrabold leading-5">LetzRyd</span>
                  <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-ink-500">{roleBadge}</span>
                </span>
              </Link>
              <span className="rounded-full border border-ink-200 bg-white px-3 py-1 text-xs font-bold text-ink-600">
                Workspace data
              </span>
            </div>
          </header>

          <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/94 px-2 py-2 shadow-[0_-12px_35px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">
        <RoleAwareNavigation role={role} items={navigation.slice(0, 6)} activePath={activePath} orientation="bottom" />
      </div>
    </div>
  );
}
