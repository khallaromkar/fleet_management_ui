import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, Inbox, XCircle, type LucideIcon } from "lucide-react";

type Tone = "brand" | "success" | "warning" | "danger" | "neutral" | "info";
type Density = "comfortable" | "compact";

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const toneClasses: Record<Tone, { badge: string; panel: string; icon: string; border: string }> = {
  brand: {
    badge: "bg-brand-50 text-brand-700 ring-brand-100",
    panel: "border-brand-100 bg-brand-50/80 text-brand-900",
    icon: "text-brand-600",
    border: "border-brand-200",
  },
  success: {
    badge: "bg-status-success/10 text-status-success ring-status-success/20",
    panel: "border-status-success/20 bg-status-success/10 text-ink-900",
    icon: "text-status-success",
    border: "border-status-success/30",
  },
  warning: {
    badge: "bg-status-warning/10 text-status-warning ring-status-warning/20",
    panel: "border-status-warning/20 bg-status-warning/10 text-ink-900",
    icon: "text-status-warning",
    border: "border-status-warning/30",
  },
  danger: {
    badge: "bg-status-danger/10 text-status-danger ring-status-danger/20",
    panel: "border-status-danger/20 bg-status-danger/10 text-ink-900",
    icon: "text-status-danger",
    border: "border-status-danger/30",
  },
  neutral: {
    badge: "bg-ink-50 text-ink-600 ring-ink-200",
    panel: "border-ink-100 bg-ink-50 text-ink-800",
    icon: "text-ink-500",
    border: "border-ink-200",
  },
  info: {
    badge: "bg-status-info/10 text-status-info ring-status-info/20",
    panel: "border-status-info/20 bg-status-info/10 text-ink-900",
    icon: "text-status-info",
    border: "border-status-info/30",
  },
};

const statusIcon: Record<Tone, LucideIcon> = {
  brand: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  neutral: Info,
  info: Info,
};

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  id?: string;
  className?: string;
}

export function SectionHeader({ eyebrow, title, description, actions, id, className }: SectionHeaderProps) {
  const headingId = id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  return (
    <div className={cx("flex flex-col gap-3 md:flex-row md:items-start md:justify-between", className)}>
      <div>
        {eyebrow ? <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-500">{eyebrow}</p> : null}
        <h2 id={headingId} className="mt-2 font-display text-xl font-bold text-ink-950 md:text-2xl">
          {title}
        </h2>
        {description ? <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-600">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

interface ResponsiveGridProps {
  children: ReactNode;
  columns?: 2 | 3 | 4;
  className?: string;
}

export function ResponsiveGrid({ children, columns = 4, className }: ResponsiveGridProps) {
  const columnClass = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 xl:grid-cols-3",
    4: "sm:grid-cols-2 xl:grid-cols-4",
  }[columns];

  return <div className={cx("grid gap-4", columnClass, className)}>{children}</div>;
}

interface StatusBadgeProps {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}

export function StatusBadge({ children, tone = "neutral", className }: StatusBadgeProps) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1", toneClasses[tone].badge, className)}>
      {children}
    </span>
  );
}

interface ConfirmationBannerProps {
  title: string;
  description?: string;
  tone?: Tone;
  action?: ReactNode;
  className?: string;
}

export function ConfirmationBanner({ title, description, tone = "success", action, className }: ConfirmationBannerProps) {
  const Icon = statusIcon[tone];

  return (
    <div className={cx("flex flex-col gap-3 rounded-card border p-4 sm:flex-row sm:items-start sm:justify-between", toneClasses[tone].panel, className)} role={tone === "danger" ? "alert" : "status"}>
      <div className="flex gap-3">
        <Icon className={cx("mt-0.5 size-5 shrink-0", toneClasses[tone].icon)} aria-hidden="true" />
        <div>
          <p className="font-bold text-ink-950">{title}</p>
          {description ? <p className="mt-1 text-sm leading-6 text-ink-600">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

interface FeedbackToastProps {
  message: string;
  detail?: string;
  tone?: Tone;
  className?: string;
}

export function FeedbackToast({ message, detail, tone = "success", className }: FeedbackToastProps) {
  const Icon = statusIcon[tone];

  return (
    <div className={cx("inline-flex max-w-md items-start gap-3 rounded-control border bg-white px-4 py-3 shadow-card", toneClasses[tone].border, className)} role={tone === "danger" ? "alert" : "status"}>
      <Icon className={cx("mt-0.5 size-5 shrink-0", toneClasses[tone].icon)} aria-hidden="true" />
      <span>
        <span className="block text-sm font-bold text-ink-950">{message}</span>
        {detail ? <span className="mt-1 block text-xs leading-5 text-ink-600">{detail}</span> : null}
      </span>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  tone?: Tone;
  helper?: string;
  icon?: LucideIcon;
  trend?: string;
  className?: string;
}

export function StatCard({ label, value, tone = "brand", helper, icon: Icon, trend, className }: StatCardProps) {
  return (
    <article className={cx("rounded-card border border-ink-100 bg-white p-5 shadow-sm", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink-500">{label}</p>
          <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink-950 md:text-3xl">{value}</p>
        </div>
        {Icon ? (
          <span className={cx("grid size-11 shrink-0 place-items-center rounded-2xl ring-1", toneClasses[tone].badge)} aria-hidden="true">
            <Icon className="size-5" />
          </span>
        ) : null}
      </div>
      {helper ? <p className="mt-3 text-sm leading-6 text-ink-600">{helper}</p> : null}
      {trend ? <StatusBadge tone={tone} className="mt-4">{trend}</StatusBadge> : null}
    </article>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}

export function EmptyState({ title, description, action, icon: Icon = Inbox, className }: EmptyStateProps) {
  return (
    <div className={cx("rounded-card border border-dashed border-ink-200 bg-ink-50/70 px-5 py-8 text-center", className)}>
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white text-ink-500 ring-1 ring-ink-100" aria-hidden="true">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold text-ink-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-600">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

interface FormFieldProps {
  label: string;
  htmlFor: string;
  children: ReactNode;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
}

export function FormField({ label, htmlFor, children, hint, error, required, className }: FormFieldProps) {
  return (
    <div className={cx("space-y-2", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-bold text-ink-800">
        {label}
        {required ? <span className="ml-1 text-status-danger" aria-hidden="true">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-xs leading-5 text-ink-500">{hint}</p> : null}
      {error ? <p className="text-xs font-semibold leading-5 text-status-danger">{error}</p> : null}
    </div>
  );
}

const controlClass = "min-h-11 w-full rounded-control border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-800 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-300 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400";

export function TextInput({ className, ...props }: ComponentPropsWithoutRef<"input">) {
  return <input className={cx(controlClass, className)} {...props} />;
}

export function TextArea({ className, ...props }: ComponentPropsWithoutRef<"textarea">) {
  return <textarea className={cx(controlClass, "min-h-28 resize-y", className)} {...props} />;
}

export function SelectInput({ className, children, ...props }: ComponentPropsWithoutRef<"select">) {
  return (
    <select className={cx(controlClass, className)} {...props}>
      {children}
    </select>
  );
}

interface ActionButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: "primary" | "secondary" | "danger";
  density?: Density;
}

export function ActionButton({ variant = "primary", density = "comfortable", className, ...props }: ActionButtonProps) {
  const variantClass = {
    primary: "bg-brand-600 text-white shadow-glow hover:bg-brand-700 focus-visible:ring-brand-600",
    secondary: "border border-ink-200 bg-white text-ink-700 shadow-sm hover:border-brand-200 hover:text-brand-700 focus-visible:ring-brand-600",
    danger: "bg-status-danger text-white shadow-sm hover:bg-red-700 focus-visible:ring-status-danger",
  }[variant];
  const densityClass = density === "compact" ? "min-h-9 px-3 py-1.5 text-xs" : "min-h-11 px-4 py-2 text-sm";

  return (
    <button
      className={cx("inline-flex items-center justify-center gap-2 rounded-full font-bold transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60", variantClass, densityClass, className)}
      {...props}
    />
  );
}
