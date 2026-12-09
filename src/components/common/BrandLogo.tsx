import Image from "next/image";

export default function BrandLogo({ compact = false }: { compact?: boolean }) {
  const name = process.env.NEXT_PUBLIC_BRAND_NAME || "Nom Entreprise";
  const size = compact ? 32 : 44;

  return (
    <span className="inline-flex items-center gap-2.5">
      <Image src="/images/logo.svg" alt="" width={size} height={size} className="shrink-0" />
      <span className={compact ? "text-sm font-bold tracking-tight text-slate-900" : "text-lg font-bold tracking-tight text-slate-900"}>
        {name}
      </span>
    </span>
  );
}
