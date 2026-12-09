"use client";

import { Eye, EyeOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function LoginPage() {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fields.get("email"), password: fields.get("password") }),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error || "Connexion impossible.");
        return;
      }
      window.location.assign("/carte-fidelite");
    } catch {
      setError("Connexion indisponible. Réessaie dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-brand-50 px-4 py-10">
      <section className="w-full max-w-sm rounded-3xl border border-brand-100 bg-white p-7 shadow-sm">
        <Image src="/images/logo.svg" alt={process.env.NEXT_PUBLIC_BRAND_NAME || "FideliCard"} width={64} height={64} priority />
        <h1 className="mt-5 text-2xl font-bold">Connexion au CMS</h1>
        <form onSubmit={submit} className="mt-6 grid gap-4">
          <label className="grid gap-2 text-sm font-medium">
            Adresse e-mail
            <input name="email" type="email" autoComplete="username" required className="rounded-xl border border-gray-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Mot de passe
            <span className="relative">
              <input name="password" type={visible ? "text" : "password"} autoComplete="current-password" required className="w-full rounded-xl border border-gray-300 py-2.5 pl-3 pr-11" />
              <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute inset-y-0 right-0 px-3">
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {error && <p role="alert" className="text-sm text-error-700">{error}</p>}
          <button disabled={busy} className="rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {busy ? "Connexion…" : "Se connecter"}
          </button>
        </form>
        <Link className="mt-5 inline-block text-sm font-medium text-brand-700" href="/fidelite/carte">Accéder à ma carte</Link>
      </section>
    </main>
  );
}
