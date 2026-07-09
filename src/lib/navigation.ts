import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  BellRing,
  CarFront,
  FileHeart,
  Gauge,
  Home,
  IndianRupee,
  MapPinned,
  MessageCircleQuestion,
  ReceiptText,
  Route,
  ShieldCheck,
  UsersRound,
  Wrench,
} from "lucide-react";

export type WorkspaceRole = "owner" | "driver";

export type ServiceColorKey =
  | "drivers"
  | "vehicles"
  | "trips"
  | "fleet"
  | "workshop"
  | "finance"
  | "alerts"
  | "access"
  | "insurance"
  | "assistant";

export interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
  serviceColor: ServiceColorKey;
  description?: string;
  ownerOnly?: boolean;
  driverOnly?: boolean;
}

export interface ServiceCard {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  color: ServiceColorKey;
  metric?: string;
  requirements: string[];
}

export const serviceColorMap: Record<ServiceColorKey, string> = {
  drivers: "#2563eb",
  vehicles: "#0891b2",
  trips: "#7c3aed",
  fleet: "#059669",
  workshop: "#ea580c",
  finance: "#ca8a04",
  alerts: "#e11d48",
  access: "#4f46e5",
  insurance: "#0d9488",
  assistant: "#9333ea",
};

export const serviceToneClasses: Record<
  ServiceColorKey,
  { text: string; bg: string; ring: string; border: string }
> = {
  drivers: {
    text: "text-service-drivers",
    bg: "bg-service-drivers/10",
    ring: "ring-service-drivers/20",
    border: "border-service-drivers/20",
  },
  vehicles: {
    text: "text-service-vehicles",
    bg: "bg-service-vehicles/10",
    ring: "ring-service-vehicles/20",
    border: "border-service-vehicles/20",
  },
  trips: {
    text: "text-service-trips",
    bg: "bg-service-trips/10",
    ring: "ring-service-trips/20",
    border: "border-service-trips/20",
  },
  fleet: {
    text: "text-service-fleet",
    bg: "bg-service-fleet/10",
    ring: "ring-service-fleet/20",
    border: "border-service-fleet/20",
  },
  workshop: {
    text: "text-service-workshop",
    bg: "bg-service-workshop/10",
    ring: "ring-service-workshop/20",
    border: "border-service-workshop/20",
  },
  finance: {
    text: "text-service-finance",
    bg: "bg-service-finance/10",
    ring: "ring-service-finance/20",
    border: "border-service-finance/20",
  },
  alerts: {
    text: "text-service-alerts",
    bg: "bg-service-alerts/10",
    ring: "ring-service-alerts/20",
    border: "border-service-alerts/20",
  },
  access: {
    text: "text-service-access",
    bg: "bg-service-access/10",
    ring: "ring-service-access/20",
    border: "border-service-access/20",
  },
  insurance: {
    text: "text-service-insurance",
    bg: "bg-service-insurance/10",
    ring: "ring-service-insurance/20",
    border: "border-service-insurance/20",
  },
  assistant: {
    text: "text-service-assistant",
    bg: "bg-service-assistant/10",
    ring: "ring-service-assistant/20",
    border: "border-service-assistant/20",
  },
};

export const ownerNavigation: NavigationItem[] = [
  {
    label: "Fleet Overview",
    href: "/owner",
    icon: Home,
    serviceColor: "fleet",
    description: "Owner operating cockpit",
    ownerOnly: true,
  },
  {
    label: "Drivers",
    href: "/owner/drivers",
    icon: UsersRound,
    serviceColor: "drivers",
    description: "Onboarding, profiles, leaderboard",
    ownerOnly: true,
  },
  {
    label: "Vehicles",
    href: "/owner/vehicles",
    icon: CarFront,
    serviceColor: "vehicles",
    description: "Assignments, diagnostics, manuals",
    ownerOnly: true,
  },
  {
    label: "Trips",
    href: "/owner/trips",
    icon: Route,
    serviceColor: "trips",
    description: "Planner, route playback, analytics",
    ownerOnly: true,
  },
  {
    label: "Live Fleet",
    href: "/owner/fleet",
    icon: MapPinned,
    serviceColor: "fleet",
    description: "Map, status lanes, swap assistant",
    ownerOnly: true,
  },
  {
    label: "Workshop",
    href: "/owner/workshop",
    icon: Wrench,
    serviceColor: "workshop",
    description: "Maintenance and repair operations",
    ownerOnly: true,
  },
  {
    label: "Profitability",
    href: "/owner/profitability",
    icon: IndianRupee,
    serviceColor: "finance",
    description: "Revenue, expenses, city ranking",
    ownerOnly: true,
  },
  {
    label: "Alerts",
    href: "/owner/alerts",
    icon: BellRing,
    serviceColor: "alerts",
    description: "Operational warnings and incidents",
    ownerOnly: true,
  },
  {
    label: "Access Control",
    href: "/owner/access-control",
    icon: ShieldCheck,
    serviceColor: "access",
    description: "Role permissions and activity",
    ownerOnly: true,
  },
  {
    label: "Insurance",
    href: "/owner/insurance",
    icon: FileHeart,
    serviceColor: "insurance",
    description: "Policies and accident risk",
    ownerOnly: true,
  },
];

export const driverNavigation: NavigationItem[] = [
  {
    label: "Driver Home",
    href: "/driver",
    icon: Home,
    serviceColor: "fleet",
    description: "My field workspace",
    driverOnly: true,
  },
  {
    label: "Expenses",
    href: "/driver/expenses",
    icon: ReceiptText,
    serviceColor: "finance",
    description: "Field expenses and reimbursements",
    driverOnly: true,
  },
  {
    label: "My Trips",
    href: "/driver/trips",
    icon: Route,
    serviceColor: "trips",
    description: "Log and review my routes",
    driverOnly: true,
  },
  {
    label: "Repairs",
    href: "/driver/repairs",
    icon: Wrench,
    serviceColor: "workshop",
    description: "Report in-route issues",
    driverOnly: true,
  },
  {
    label: "Vehicle",
    href: "/driver/vehicle",
    icon: Gauge,
    serviceColor: "vehicles",
    description: "Assigned vehicle guidance",
    driverOnly: true,
  },
  {
    label: "Assistant",
    href: "/driver/assistant",
    icon: MessageCircleQuestion,
    serviceColor: "assistant",
    description: "Sample vehicle answers",
    driverOnly: true,
  },
];

export const ownerServiceCards: ServiceCard[] = [
  {
    title: "Driver command",
    description: "Onboarding queue, behavior score, incidents, and leaderboard health.",
    href: "/owner/drivers",
    icon: UsersRound,
    color: "drivers",
    metric: "42 drivers · 91 avg score",
    requirements: ["REQ-drivers-001", "REQ-experience-001"],
  },
  {
    title: "Vehicle readiness",
    description: "Assignments, diagnostics, fuel quality, manual topics, and FAQ coverage.",
    href: "/owner/vehicles",
    icon: CarFront,
    color: "vehicles",
    metric: "68 vehicles · 7 need attention",
    requirements: ["REQ-vehicles-001", "REQ-experience-001"],
  },
  {
    title: "Trip operations",
    description: "Planner, dead-kilometer preview, route replay, and revenue analytics.",
    href: "/owner/trips",
    icon: Route,
    color: "trips",
    metric: "128 trips this week",
    requirements: ["REQ-trips-001", "REQ-experience-001"],
  },
  {
    title: "Live fleet map",
    description: "Moving vehicles, status lanes, and swap recommendations for downtime.",
    href: "/owner/fleet",
    icon: MapPinned,
    color: "fleet",
    metric: "31 active · 4 workshop",
    requirements: ["REQ-fleet-001", "REQ-experience-001"],
  },
  {
    title: "Workshop desk",
    description: "Maintenance timeline, open repairs, campaign cards, and cost review.",
    href: "/owner/workshop",
    icon: Wrench,
    color: "workshop",
    metric: "12 jobs · 5 urgent",
    requirements: ["REQ-workshop-001", "REQ-experience-001"],
  },
  {
    title: "Profitability pulse",
    description: "Revenue, expenses, margins, and city-level performance ranking.",
    href: "/owner/profitability",
    icon: BarChart3,
    color: "finance",
    metric: "₹18.4L revenue",
    requirements: ["REQ-owner-operations-001", "REQ-experience-001"],
  },
  {
    title: "Alert center",
    description: "Severity filters for operational warnings, unusual access, and incidents.",
    href: "/owner/alerts",
    icon: BellRing,
    color: "alerts",
    metric: "9 open · 2 critical",
    requirements: ["REQ-owner-operations-001", "REQ-access-001"],
  },
  {
    title: "Controls and access",
    description: "Access matrix, activity trails, and role permission boundaries.",
    href: "/owner/access-control",
    icon: Activity,
    color: "access",
    metric: "3 roles · 2 audits",
    requirements: ["REQ-access-001", "REQ-owner-operations-001"],
  },
  {
    title: "Insurance cover",
    description: "Policy expiry, renewal appointments, claim status, and accident-risk alerts.",
    href: "/owner/insurance",
    icon: FileHeart,
    color: "insurance",
    metric: "2 policies · 1 renewal",
    requirements: ["REQ-owner-operations-001", "REQ-insurance-001"],
  },
];

export const driverServiceCards: ServiceCard[] = [
  {
    title: "Log expense",
    description: "Capture fuel, toll, meal, or repair spend with receipt metadata.",
    href: "/driver/expenses",
    icon: ReceiptText,
    color: "finance",
    metric: "3 pending reimbursements",
    requirements: ["REQ-driver-field-001", "REQ-experience-001"],
  },
  {
    title: "Log my trip",
    description: "Record start, end, dead kilometers, and assigned vehicle context.",
    href: "/driver/trips",
    icon: Route,
    color: "trips",
    metric: "2 trips today",
    requirements: ["REQ-trips-001", "REQ-access-001"],
  },
  {
    title: "Report repair",
    description: "Send issue details and photo names for in-route vehicle problems.",
    href: "/driver/repairs",
    icon: Wrench,
    color: "workshop",
    metric: "1 open report",
    requirements: ["REQ-driver-field-001", "REQ-experience-001"],
  },
  {
    title: "Assigned vehicle",
    description: "Open model guidance, manual topics, OBD snapshot, fuel context, and health signals.",
    href: "/driver/vehicle",
    icon: Gauge,
    color: "vehicles",
    metric: "MH 12 RT 4550 clear",
    requirements: ["REQ-vehicles-001", "REQ-access-001"],
  },
  {
    title: "Ask assistant",
    description: "Use sample answers for warning lights, tyres, batteries, and noises.",
    href: "/driver/assistant",
    icon: MessageCircleQuestion,
    color: "assistant",
    metric: "Voice-ready sample flow",
    requirements: ["REQ-driver-assistant-001", "REQ-vehicles-001"],
  },
];

export const workspaceStats = {
  owner: [
    { label: "Monthly revenue", value: "₹18.4L", tone: "finance" as ServiceColorKey },
    { label: "Active vehicles", value: "31", tone: "fleet" as ServiceColorKey },
    { label: "Avg driver score", value: "91", tone: "drivers" as ServiceColorKey },
    { label: "Open alerts", value: "9", tone: "alerts" as ServiceColorKey },
  ],
  driver: [
    { label: "Assigned vehicle", value: "MH 12 RT 4550", tone: "vehicles" as ServiceColorKey },
    { label: "Trips today", value: "2", tone: "trips" as ServiceColorKey },
    { label: "Pending claims", value: "3", tone: "finance" as ServiceColorKey },
    { label: "Safety status", value: "Clear", tone: "fleet" as ServiceColorKey },
  ],
};
