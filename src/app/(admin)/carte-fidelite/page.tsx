"use client";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import LoyaltyTabs from "@/components/loyalty/LoyaltyTabs";
import type { LoyaltyDashboardData } from "@/types/loyalty";
import {
  Award,
  Cake,
  Clock,
  Gift,
  Loader2,
  RefreshCcw,
  Sparkles,
  Stamp,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

const formatDateOnly = (value?: string | null) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));
};

const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || "Nom Entreprise";

export default function LoyaltyDashboardPage() {
  const [data, setData] = useState<LoyaltyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/loyalty/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Erreur de chargement du tableau de bord.");
      const json = (await res.json()) as LoyaltyDashboardData;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div>
      <PageBreadCrumb pageTitle="Carte Fidélité — Dashboard" />
      <LoyaltyTabs />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Programme Carte Fidélité {brandName}
          </h1>
          <p className="text-sm text-gray-500">
            Vue d&apos;ensemble des membres, derniers tampons, cadeaux offerts et anniversaires.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <RefreshCcw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Actualiser
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-brand-500" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Clients avec carte
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Users className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-gray-900">
                {data.totalClients}
              </p>
              {data.pendingClients > 0 ? (
                <Link
                  href="/carte-fidelite/clients?status=pending"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-amber-600 hover:underline"
                >
                  <Clock className="h-3.5 w-3.5" />
                  {data.pendingClients} demande(s) en attente
                </Link>
              ) : (
                <p className="mt-2 text-xs text-gray-400">Cartes actives</p>
              )}
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Tampons attribués
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Stamp className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-gray-900">
                {data.totalStamps}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                Objectif : {data.settings.stamps_required} tampons / cadeau
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Cadeaux offerts
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Gift className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-gray-900">
                {data.totalGifts}
              </p>
              <p className="mt-2 text-xs text-gray-400">Récompenses validées</p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Anniversaires aujourd&apos;hui
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-50 text-pink-600">
                  <Cake className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-gray-900">
                {data.todayBirthdays.length}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                {data.todayBirthdays.length > 0
                  ? "Cliquez sur un profil pour envoyer un vœu"
                  : "Aucun anniversaire aujourd'hui"}
              </p>
            </div>
          </div>

          {/* Anniversaires du jour */}
          {data.todayBirthdays.length > 0 && (
            <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-pink-700">
                  <Cake className="h-5 w-5" />
                  <h2 className="font-semibold">Anniversaires du jour</h2>
                </div>
                <Link
                  href="/carte-fidelite/clients?birthday=today"
                  className="text-xs font-medium text-pink-700 underline"
                >
                  Voir dans Clients
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.todayBirthdays.map((client) => (
                  <Link
                    key={client.id}
                    href={`/carte-fidelite/clients?open=${client.id}`}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-pink-200 bg-white p-3.5 transition hover:border-pink-400"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {client.first_name} {client.last_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {client.email || client.phone || "Sans contact"}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-1 text-xs font-medium text-pink-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      Souhaiter
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Derniers inscrits + Derniers tampons */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Derniers inscrits */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-brand-500" />
                  <h2 className="text-base font-semibold text-gray-900">
                    Derniers inscrits
                  </h2>
                </div>
                <Link
                  href="/carte-fidelite/clients"
                  className="text-xs font-medium text-brand-600 hover:underline"
                >
                  Tous les clients
                </Link>
              </div>

              {data.recentClients.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  Aucun client fidélité enregistré pour le moment.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.recentClients.map((client) => (
                    <Link
                      key={client.id}
                      href={`/carte-fidelite/clients?open=${client.id}`}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 p-3 transition hover:bg-gray-50"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {client.first_name} {client.last_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          Inscrit le {formatDateOnly(client.created_at)} •{" "}
                          {client.stamps_count}/{data.settings.stamps_required} tampons
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          client.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {client.status === "active" ? "Actif" : "En attente"}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Derniers tampons / cadeaux */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-brand-500" />
                  <h2 className="text-base font-semibold text-gray-900">
                    Derniers tampons & cadeaux
                  </h2>
                </div>
              </div>

              {data.recentStamps.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  Aucun tampon ajouté pour le moment.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.recentStamps.map((stamp) => (
                    <div
                      key={stamp.id}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 p-3"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {stamp.first_name} {stamp.last_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDateTime(stamp.created_at)}
                          {stamp.added_by ? ` • par ${stamp.added_by}` : ""}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          stamp.type === "gift_redeemed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-brand-50 text-brand-700"
                        }`}
                      >
                        {stamp.type === "gift_redeemed" ? "🎁 Cadeau remis" : "+1 Tampon"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
