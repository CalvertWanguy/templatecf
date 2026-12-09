"use client";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import LoyaltyTabs from "@/components/loyalty/LoyaltyTabs";
import QrCodeCanvas from "@/components/loyalty/QrCodeCanvas";
import type { LoyaltySettings } from "@/types/loyalty";
import { CheckCircle2, Copy, ExternalLink, Loader2, QrCode, Save } from "lucide-react";
import { useEffect, useState } from "react";

const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || "FideliCard";

export default function LoyaltySettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stampsRequired, setStampsRequired] = useState(10);
  const [birthdayMessage, setBirthdayMessage] = useState("");
  const [autoApprove, setAutoApprove] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }

    fetch("/api/loyalty/settings", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Paramètres indisponibles.");
        return res.json();
      })
      .then((data: LoyaltySettings) => {
        setStampsRequired(data.stamps_required || 10);
        setBirthdayMessage(data.birthday_message || "");
        setAutoApprove(Boolean(data.auto_approve));
      })
      .catch(() => {
        setFeedback({ type: "error", text: "Impossible de charger les paramètres." });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/loyalty/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stamps_required: stampsRequired,
          birthday_message: birthdayMessage,
          auto_approve: autoApprove,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erreur de sauvegarde.");
      setFeedback({ type: "success", text: "Paramètres enregistrés avec succès." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Erreur de sauvegarde.",
      });
    } finally {
      setSaving(false);
    }
  };

  const registrationUrl = origin ? `${origin}/fidelite/inscription` : "/fidelite/inscription";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const previewMessage = birthdayMessage
    .replace(/\{prenom\}/gi, "Marie")
    .replace(/\{nom\}/gi, "Jean");

  return (
    <div>
      <PageBreadCrumb pageTitle="Carte Fidélité — Paramètres" />
      <LoyaltyTabs />

      {loading ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <Loader2 className="h-7 w-7 animate-spin text-brand-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Formulaire Paramètres */}
          <form
            onSubmit={handleSave}
            className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 lg:col-span-2"
          >
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Configuration du programme fidélité
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Personnalisez le message d&apos;anniversaire et les règles de la carte.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Message d&apos;anniversaire préenregistré
              </label>
              <textarea
                rows={4}
                value={birthdayMessage}
                onChange={(e) => setBirthdayMessage(e.target.value)}
                placeholder="Joyeux anniversaire {prenom} ! ..."
                className="w-full rounded-xl border border-gray-300 bg-white p-3.5 text-sm text-gray-900 outline-hidden transition focus:border-brand-400 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                Astuce : utilisez <code className="rounded bg-gray-100 px-1 py-0.5 dark:bg-gray-800">{"{prenom}"}</code> et{" "}
                <code className="rounded bg-gray-100 px-1 py-0.5 dark:bg-gray-800">{"{nom}"}</code> pour personnaliser automatiquement.
              </p>

              <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50/50 p-3.5 text-sm text-gray-700 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-gray-200">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">
                  Aperçu pour Marie Jean :
                </span>
                {previewMessage || "—"}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Nombre de tampons pour 1 cadeau
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={stampsRequired}
                  onChange={(e) => setStampsRequired(Number(e.target.value) || 10)}
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white px-4 text-sm text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Inscription via QR Code
                </label>
                <button
                  type="button"
                  onClick={() => setAutoApprove((v) => !v)}
                  className="flex h-11 w-full items-center justify-between rounded-xl border border-gray-300 px-4 text-sm dark:border-gray-700"
                >
                  <span className="text-gray-700 dark:text-gray-200">
                    {autoApprove ? "Acceptation automatique" : "Validation manuelle requise"}
                  </span>
                  <span
                    className={`relative h-6 w-11 rounded-full transition ${
                      autoApprove ? "bg-brand-500" : "bg-gray-300 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                        autoApprove ? "left-[22px]" : "left-0.5"
                      }`}
                    />
                  </span>
                </button>
              </div>
            </div>

            {feedback && (
              <div
                className={`flex items-center gap-2 rounded-xl p-3 text-sm ${
                  feedback.type === "success"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    : "bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-400"
                }`}
              >
                {feedback.type === "success" && <CheckCircle2 className="h-4 w-4" />}
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Enregistrer les paramètres
            </button>
          </form>

          {/* QR Code du comptoir */}
          <div className="flex flex-col items-center justify-between rounded-2xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900">
            <div>
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <QrCode className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                QR Code d&apos;inscription (Comptoir)
              </h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Les clients scannent ce QR code pour créer leur carte fidélité digitale.
              </p>
            </div>

            <div className="my-5">
              <QrCodeCanvas
                value={registrationUrl}
                size={190}
                label={`Scanner pour obtenir la carte ${brandName}`}
                downloadFileName="qr-inscription-fidelite.png"
              />
            </div>

            <div className="w-full space-y-2">
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Lien copié !" : "Copier le lien d'inscription"}
              </button>
              <a
                href="/fidelite/inscription"
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-100 px-3 py-2 text-xs font-medium text-gray-800 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Ouvrir la page d&apos;inscription
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
