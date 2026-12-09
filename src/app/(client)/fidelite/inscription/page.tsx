"use client";

import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || "FideliCard";

export default function LoyaltyRegistrationPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "lookup">("register");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [lookupIdentifier, setLookupIdentifier] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pendingToken, setPendingToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/loyalty/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          birth_date: birthDate,
          phone: phone || null,
          email: email || null,
          source: "public",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erreur lors de l'inscription.");

      const client = json.client;
      if (typeof window !== "undefined" && client?.qr_token) {
        window.localStorage.setItem("cf-loyalty-token", client.qr_token);
      }

      if (client.status === "pending") {
        setPendingToken(client.qr_token);
      } else {
        router.push(`/fidelite/carte/${client.qr_token}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/loyalty/card/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: lookupIdentifier,
          first_name: firstName,
          last_name: lastName,
          birth_date: birthDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Carte introuvable.");

      if (typeof window !== "undefined" && json.qr_token) {
        window.localStorage.setItem("cf-loyalty-token", json.qr_token);
      }
      router.push(`/fidelite/carte/${json.qr_token}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Carte introuvable.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-gradient-to-b from-orange-50/70 to-white px-4 py-10 dark:from-gray-950 dark:to-gray-900">
      <div className="mx-auto max-w-md rounded-3xl border border-orange-100 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/images/logo.svg"
            alt={brandName}
            width={130}
            height={52}
            className="mb-3 h-auto w-32 object-contain"
          />
          <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {mode === "register" ? "Obtenez votre carte digitale" : "Retrouver ma carte"}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {mode === "register"
              ? "Cumulez des tampons à chaque visite et recevez des cadeaux + une surprise pour votre anniversaire !"
              : "Entrez votre code carte, email, téléphone ou votre nom et date de naissance."}
          </p>
        </div>

        {!pendingToken && (
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                mode === "register"
                  ? "bg-white text-gray-900 shadow-xs dark:bg-gray-900 dark:text-white"
                  : "text-gray-600 dark:text-gray-400"
              }`}
            >
              Nouvelle carte
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("lookup");
                setError("");
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                mode === "lookup"
                  ? "bg-white text-gray-900 shadow-xs dark:bg-gray-900 dark:text-white"
                  : "text-gray-600 dark:text-gray-400"
              }`}
            >
              J&apos;ai déjà une carte
            </button>
          </div>
        )}

        {pendingToken ? (
          <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-center dark:border-amber-500/30 dark:bg-amber-500/10">
            <Clock className="mx-auto h-10 w-10 text-amber-600 dark:text-amber-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Demande envoyée !
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Votre demande d&apos;inscription est en attente de validation par l&apos;équipe {brandName}.
            </p>
            <Link
              href={`/fidelite/carte/${pendingToken}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              Voir ma carte digitale
            </Link>
          </div>
        ) : mode === "lookup" ? (
          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Code carte (CF-…) ou contact de la carte
              </label>
              <input
                value={lookupIdentifier}
                onChange={(e) => setLookupIdentifier(e.target.value)}
                placeholder="Ex. CF-… ou votre adresse e-mail"
                className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
            </div>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-gray-200 dark:border-gray-800" />
              <span className="mx-3 text-[11px] uppercase text-gray-400">Identité requise si vous utilisez un contact</span>
              <div className="flex-grow border-t border-gray-200 dark:border-gray-800" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Prénom
                </label>
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Prénom"
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Nom
                </label>
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Nom"
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Date de naissance
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-error-50 p-3 text-xs text-error-600 dark:bg-error-500/10 dark:text-error-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white shadow-md transition hover:bg-brand-600 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Voir ma carte
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Prénom *
                </label>
                <input
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Votre prénom"
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Nom *
                </label>
                <input
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Votre nom"
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Date de naissance *
              </label>
              <input
                required
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Téléphone / WhatsApp (optionnel)
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+509 ..."
                className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Email (optionnel)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-error-50 p-3 text-xs text-error-600 dark:bg-error-500/10 dark:text-error-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white shadow-md transition hover:bg-brand-600 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Créer ma carte fidélité
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
