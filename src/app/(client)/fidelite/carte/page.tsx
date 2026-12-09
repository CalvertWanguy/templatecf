"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function LoyaltyCardEntryPage() {
  const router = useRouter();

  useEffect(() => {
    const savedToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("cf-loyalty-token")
        : null;

    if (savedToken) {
      router.replace(`/fidelite/carte/${encodeURIComponent(savedToken)}`);
    } else {
      router.replace("/fidelite/inscription");
    }
  }, [router]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
    </div>
  );
}
