import LoyaltySidebar from "@/components/loyalty/LoyaltySidebar";
import { getAdmin } from "@/lib/admin-session";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/connexion");

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <LoyaltySidebar />
      <main className="mx-auto w-full min-w-0 max-w-7xl px-3 py-4 [overflow-wrap:anywhere] sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  );
}
