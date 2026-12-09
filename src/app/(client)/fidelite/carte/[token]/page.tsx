"use client";

import { formatManualCardCode } from "@/lib/manual-card-code";
import QrCodeCanvas from "@/components/loyalty/QrCodeCanvas";
import type { LoyaltyClient, LoyaltySettings, LoyaltyStamp } from "@/types/loyalty";
import {
  Award,
  Bell,
  Cake,
  CheckCircle2,
  Clock,
  Download,
  Gift,
  Loader2,
  RefreshCcw,
} from "lucide-react";
import BrandLogo from "@/components/common/BrandLogo";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface CardResponse {
  client: LoyaltyClient;
  settings: LoyaltySettings;
  stamps: LoyaltyStamp[];
  birthdayToday: boolean;
  birthdayMessage: string | null;
}

const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || "Nom Entreprise";

export default function DigitalLoyaltyCardPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || "";

  const [data, setData] = useState<CardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [origin, setOrigin] = useState("");
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string>("");

  const loadCard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/loyalty/card/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Carte introuvable.");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de charger la carte.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      window.localStorage.setItem("cf-loyalty-token", token);

      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
      setIsInstalled(standalone);

      if ("serviceWorker" in navigator) {
        void navigator.serviceWorker.register("/sw.js", { scope: "/fidelite/" }).catch(() => {});
      }

      const handleBeforeInstall = (e: Event) => {
        e.preventDefault();
        setInstallPrompt(e as BeforeInstallPromptEvent);
      };
      const handleAppInstalled = () => {
        setIsInstalled(true);
        setInstallPrompt(null);
        setShowInstallHelp(false);
      };
      window.addEventListener("beforeinstallprompt", handleBeforeInstall);
      window.addEventListener("appinstalled", handleAppInstalled);
      return () => {
        window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
        window.removeEventListener("appinstalled", handleAppInstalled);
      };
    }
  }, [token]);

  useEffect(() => {
    loadCard();
  }, [loadCard]);

  const handleInstallPwa = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstallPrompt(null);
        setIsInstalled(true);
      }
      return;
    }
    setShowInstallHelp((prev) => !prev);
  };

  const handleEnableNotifications = async () => {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      setNotifStatus("Les notifications sont en cours de configuration.");
      return;
    }
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setNotifStatus("Notifications indisponibles sur ce navigateur. Sur iPhone, installez la carte sur l’écran d’accueil.");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setNotifStatus("Autorisez les notifications dans les réglages du navigateur, puis réessayez.");
        return;
      }

      await navigator.serviceWorker.register("/sw.js", { scope: "/fidelite/" });
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription()
        ?? await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: publicKey,
        });
      const response = await fetch("/api/loyalty/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, ...subscription.toJSON() }),
      });
      if (!response.ok) throw new Error("Inscription refusée");
      setNotifStatus("Notifications activées sur cet appareil !");
    } catch {
      setNotifStatus("Impossible d’activer les notifications. Réessayez dans un instant.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="rounded-2xl border border-error-200 bg-error-50 p-6 text-sm text-error-600">
          {error || "Carte fidélité introuvable."}
        </p>
      </div>
    );
  }

  const { client, settings, stamps, birthdayToday, birthdayMessage } = data;
  const stampsRequired = settings.stamps_required || 10;
  const manualCode = formatManualCardCode(client.qr_token);
  const cardUrl = origin ? `${origin}/fidelite/carte/${client.qr_token}` : "";

  return (
    <div className="min-h-dvh bg-gradient-to-b from-brand-50 to-[#fffaf5] px-4 py-8">
      <div className="mx-auto max-w-md space-y-5">
        {/* Bannière Anniversaire */}
        {birthdayToday && birthdayMessage && (
          <div className="rounded-3xl border border-pink-200 bg-gradient-to-r from-pink-50 to-orange-50 p-5 text-rose-900">
            <div className="mb-1 flex items-center gap-2 text-sm font-bold">
              <Cake className="h-5 w-5" />
              Joyeux Anniversaire {client.first_name} !
            </div>
            <p className="text-sm leading-relaxed text-rose-800">{birthdayMessage}</p>
          </div>
        )}

        {/* Carte Digitale */}
        <div className="overflow-hidden rounded-3xl border border-brand-100 bg-white shadow-sm">
          {/* Top header */}
          <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-amber-50 p-6 text-brand-900">
            <div className="flex items-center justify-between">
              <BrandLogo compact />
              <button
                type="button"
                onClick={loadCard}
                aria-label="Actualiser la carte"
                className="rounded-full bg-white p-2 text-brand-800 transition hover:bg-brand-100"
              >
                <RefreshCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-brand-800">Carte Fidélité</p>
                <h1 className="text-xl font-bold [overflow-wrap:anywhere] sm:text-2xl">
                  {client.first_name} {client.last_name}
                </h1>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  client.status === "active"
                    ? "bg-white text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {client.status === "active" ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Active
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" /> En attente
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Tampons */}
          <div className="p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                <Award className="h-4 w-4 text-brand-500" />
                Mes Tampons : {client.stamps_count} / {stampsRequired}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <Gift className="h-3.5 w-3.5" />
                {client.gifts_count} cadeau(x)
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              {Array.from({ length: stampsRequired }).map((_, idx) => {
                const filled = idx < client.stamps_count;
                return (
                  <div
                    key={idx}
                    className={`flex h-12 items-center justify-center rounded-2xl border text-sm font-bold transition ${
                      filled
                        ? "border-brand-500 bg-brand-600 text-white shadow-sm"
                        : "border-dashed border-gray-300 bg-gray-50 text-gray-400"
                    }`}
                  >
                    {filled ? "✓" : idx + 1}
                  </div>
                );
              })}
            </div>

            {client.stamps_count >= stampsRequired && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-700">
                🎉 Félicitations ! Votre cadeau est prêt au comptoir {brandName} !
              </div>
            )}

            {/* QR Code personnel */}
            <div className="mt-6 flex flex-col items-center border-t border-gray-100 pt-6">
              <QrCodeCanvas
                value={cardUrl || client.qr_token}
                size={165}
                label="Présentez ce QR code en caisse"
              />
              {manualCode && (
                <div className="mt-4 w-full rounded-xl border border-brand-100 bg-brand-50 px-3 py-2 text-center">
                  <p className="text-xs font-medium text-brand-800">Code à saisir manuellement</p>
                  <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-brand-900">{manualCode}</p>
                </div>
              )}
            </div>

            {/* PWA Install + Notifications */}
            <div className="mt-5 space-y-2.5 border-t border-gray-100 pt-5">
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-100 px-4 py-2.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-200"
              >
                <Download className="h-4 w-4" />
                {isInstalled ? "Application installée" : "Installer l’application sur mon téléphone"}
              </button>

              {showInstallHelp && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-left text-[11px] leading-relaxed text-gray-600">
                  <p className="font-semibold text-gray-800">
                    {isInstalled ? "Votre carte est accessible depuis l’écran d’accueil." : "Comment installer sur votre téléphone"}
                  </p>
                  {!isInstalled && <p className="mt-1">
                    • <strong>Android (Chrome)</strong> : menu ⋮ en haut à droite → « Installer l&apos;application » ou « Ajouter à l&apos;écran d&apos;accueil ».
                  </p>}
                  {!isInstalled && <p className="mt-0.5">
                    • <strong>iPhone (Safari)</strong> : bouton Partager → « Sur l&apos;écran d&apos;accueil ».
                  </p>}
                </div>
              )}

            <button
              type="button"
              onClick={handleEnableNotifications}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Bell className="h-4 w-4 text-brand-500" />
              Activer les notifications
            </button>

              {notifStatus && (
                <p className="text-center text-xs leading-relaxed text-gray-500">
                  {notifStatus}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Historique */}
        {stamps.length > 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">
              Activité récente
            </h2>
            <div className="space-y-2">
              {stamps.slice(0, 6).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between text-xs text-gray-600"
                >
                  <span>{s.type === "gift_redeemed" ? "🎁 Cadeau remis" : "✓ +1 Tampon"}</span>
                  <span className="text-gray-400">
                    {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(
                      new Date(s.created_at),
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
