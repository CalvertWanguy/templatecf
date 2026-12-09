"use client";

import BrandLogo from "@/components/common/BrandLogo";
import LogoutButton from "@/components/loyalty/LogoutButton";
import { LayoutDashboard, Menu, Settings, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const links = [
  { name: "Tableau de bord", href: "/carte-fidelite", icon: LayoutDashboard },
  { name: "Clients", href: "/carte-fidelite/clients", icon: Users },
  { name: "Paramètres", href: "/carte-fidelite/parametres", icon: Settings },
];

export default function LoyaltySidebar() {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) drawer.current?.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  const navigation = (
    <>
      <nav aria-label="Navigation du CMS" className="grid gap-1.5">
        {links.map(({ name, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              onClick={() => drawer.current?.close()}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${active
                ? "bg-brand-50 text-brand-800"
                : "text-slate-700 hover:bg-slate-50 hover:text-slate-950"}`}
            >
              <Icon size={18} className="shrink-0" aria-hidden="true" />
              {name}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto grid gap-2 border-t border-gray-200 pt-4 text-sm">
        <Link href="/fidelite/carte" className="flex min-h-11 items-center rounded-lg px-3 text-slate-700 hover:bg-slate-50">
          Espace client
        </Link>
        <LogoutButton />
      </div>
    </>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r border-gray-200 bg-white p-5 lg:flex">
        <Link href="/carte-fidelite" className="px-2 py-1">
          <BrandLogo compact />
        </Link>
        {navigation}
      </aside>

      <header className="flex items-center gap-3 border-b border-gray-200 bg-white px-3 py-2.5 lg:hidden">
        <button
          type="button"
          aria-label="Ouvrir le menu du CMS"
          aria-haspopup="dialog"
          aria-controls="cms-menu"
          onClick={() => drawer.current?.showModal()}
          className="grid size-11 shrink-0 place-items-center rounded-lg border border-gray-200 text-slate-700 hover:bg-slate-50"
        >
          <Menu size={21} aria-hidden="true" />
        </button>
        <BrandLogo compact />
      </header>

      <dialog
        id="cms-menu"
        ref={drawer}
        aria-label="Menu du CMS"
        className="m-0 h-dvh max-h-none w-72 max-w-[calc(100vw-2rem)] bg-white p-0 backdrop:bg-slate-950/40"
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        <div className="flex min-h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between gap-2">
            <BrandLogo compact />
            <button
              type="button"
              aria-label="Fermer le menu du CMS"
              onClick={() => drawer.current?.close()}
              className="grid size-11 shrink-0 place-items-center rounded-lg text-slate-700 hover:bg-slate-50"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {navigation}
        </div>
      </dialog>
    </>
  );
}
