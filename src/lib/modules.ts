import {
  LayoutDashboard,
  Briefcase,
  Users,
  Boxes,
  RefreshCw,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export type Action = "view" | "create" | "edit" | "delete" | "manage";

export type ModuleDef = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  actions: Action[];
  tabs?: { label: string; href: string }[];
};

// Add a new working-site module here and it shows up in the sidebar and in the role editor.
export const MODULES: ModuleDef[] = [
  { key: "dashboard", label: "Dashboard", href: "/", icon: LayoutDashboard, actions: ["view"] },
  {
    key: "jobs",
    label: "Jobs",
    href: "/jobs",
    icon: Briefcase,
    actions: ["view", "create", "edit", "delete"],
  },
  {
    key: "relationships",
    label: "Relationships",
    href: "/relationships",
    icon: Users,
    actions: ["view", "create", "edit", "delete"],
  },
  {
    key: "inventory",
    label: "Inventory",
    href: "/inventory",
    icon: Boxes,
    actions: ["view", "create", "edit", "delete"],
  },
  { key: "sync", label: "PSA Sync", href: "/sync", icon: RefreshCw, actions: ["view", "manage"] },
  {
    key: "admin",
    label: "Administration",
    href: "/admin/users",
    icon: ShieldCheck,
    actions: ["manage"],
    tabs: [
      { label: "Users", href: "/admin/users" },
      { label: "Roles & access", href: "/admin/roles" },
    ],
  },
];

export const moduleByKey = (k: string) => MODULES.find((m) => m.key === k);
