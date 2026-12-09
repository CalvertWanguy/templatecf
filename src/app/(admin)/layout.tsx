import BrandLogo from "@/components/common/BrandLogo";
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
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-6">
          <Link href="/carte-fidelite" aria-label="Tableau de bord">
            <BrandLogo compact />
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm sm:justify-end">
            <Link href="/fidelite/carte" className="inline-flex min-h-11 items-center text-gray-700 hover:text-brand-700">Espace client</Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-3 py-4 [overflow-wrap:anywhere] sm:px-6 sm:py-6">{children}</main>
    </>
  );
}
