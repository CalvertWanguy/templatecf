import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-session";
import LogoutButton from "@/components/loyalty/LogoutButton";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/connexion");

  return (
    <>
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/carte-fidelite" className="font-bold text-brand-700">
            {process.env.NEXT_PUBLIC_BRAND_NAME || "FideliCard"} · Administration
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/fidelite/carte" className="text-gray-600 hover:text-brand-700">Espace client</Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </>
  );
}
