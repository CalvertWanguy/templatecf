"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Settings, Users } from "lucide-react";

const tabs = [
  { name: "Dashboard", href: "/carte-fidelite", icon: LayoutDashboard, exact: true },
  { name: "Clients", href: "/carte-fidelite/clients", icon: Users, exact: false },
  { name: "Paramètres", href: "/carte-fidelite/parametres", icon: Settings, exact: false },
];

export default function LoyaltyTabs() {
  const pathname = usePathname();

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-gray-200 pb-4 dark:border-gray-800">
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const Icon = tab.icon;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              active
                ? "bg-brand-500 text-white shadow-theme-xs"
                : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-300 dark:ring-gray-800 dark:hover:bg-gray-800"
            }`}
          >
            <Icon className="h-4 w-4" />
            {tab.name}
          </Link>
        );
      })}
    </div>
  );
}
