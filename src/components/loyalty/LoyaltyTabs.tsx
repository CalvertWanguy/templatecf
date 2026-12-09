"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Settings, Users } from "lucide-react";

const tabs = [
  { name: "Tableau de bord", href: "/carte-fidelite", icon: LayoutDashboard, exact: true },
  { name: "Clients", href: "/carte-fidelite/clients", icon: Users, exact: false },
  { name: "Paramètres", href: "/carte-fidelite/parametres", icon: Settings, exact: false },
];

export default function LoyaltyTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation du CMS" className="mb-5 grid grid-cols-3 gap-1.5 border-b border-gray-200 pb-3 sm:mb-6 sm:flex sm:flex-wrap sm:gap-2 sm:pb-4">
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const Icon = tab.icon;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-xs leading-tight font-medium transition sm:min-h-11 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm ${
              active
                ? "bg-brand-600 text-white shadow-theme-xs"
                : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {tab.name}
          </Link>
        );
      })}
    </nav>
  );
}
