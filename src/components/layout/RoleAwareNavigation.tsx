import Link from "next/link";
import type { NavigationItem, WorkspaceRole } from "@/lib/navigation";
import { serviceToneClasses } from "@/lib/navigation";

interface RoleAwareNavigationProps {
  role: WorkspaceRole;
  items: NavigationItem[];
  activePath: string;
  orientation?: "sidebar" | "bottom" | "drawer";
}

export function RoleAwareNavigation({
  role,
  items,
  activePath,
  orientation = "sidebar",
}: RoleAwareNavigationProps) {
  const label = role === "owner" ? "Owner workspace navigation" : "Driver workspace navigation";
  const isBottom = orientation === "bottom";

  return (
    <nav aria-label={label} className={isBottom ? "w-full" : "space-y-2"}>
      <ul className={isBottom ? "grid grid-cols-4 gap-1 sm:grid-cols-6" : "space-y-2"}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = activePath === item.href;
          const tone = serviceToneClasses[item.serviceColor];

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "group flex rounded-control border text-sm font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2",
                  isBottom
                    ? "min-h-14 flex-col items-center justify-center gap-1 border-transparent px-2 py-2 text-center text-[11px] leading-tight"
                    : "items-start gap-3 px-3 py-3",
                  active
                    ? `${tone.bg} ${tone.border} ${tone.text} shadow-sm`
                    : "border-transparent text-ink-600 hover:border-ink-200 hover:bg-white hover:text-ink-950",
                ].join(" ")}
              >
                <span
                  className={[
                    "grid shrink-0 place-items-center rounded-xl ring-1",
                    isBottom ? "size-7" : "size-9",
                    active ? `${tone.bg} ${tone.ring}` : "bg-ink-50 text-ink-500 ring-ink-100 group-hover:text-ink-800",
                  ].join(" ")}
                  aria-hidden="true"
                >
                  <Icon className={isBottom ? "size-4" : "size-5"} strokeWidth={2.2} />
                </span>
                <span className={isBottom ? "line-clamp-1" : "min-w-0"}>
                  <span className="block">{item.label}</span>
                  {!isBottom && item.description ? (
                    <span className="mt-0.5 block text-xs font-medium leading-5 text-ink-500">
                      {item.description}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
