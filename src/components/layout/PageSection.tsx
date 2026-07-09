import type { ReactNode } from "react";
import { SectionHeader } from "@/components/ui/primitives";

interface PageSectionProps {
  title: string;
  description?: string;
  requirements: string[];
  actions?: ReactNode;
  children: ReactNode;
}

export function PageSection({ title, description, actions, children }: PageSectionProps) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  return (
    <section aria-labelledby={id} className="rounded-card border border-ink-100 bg-white p-4 shadow-card sm:p-5 lg:p-6">
      <SectionHeader
        id={id}
        className="mb-5"
        title={title}
        description={description}
        actions={actions}
      />
      {children}
    </section>
  );
}
