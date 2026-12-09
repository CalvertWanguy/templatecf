"use client";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import LoyaltyTabs from "@/components/loyalty/LoyaltyTabs";
import QrCodeCanvas from "@/components/loyalty/QrCodeCanvas";
import type { LoyaltyClient, LoyaltySettings, LoyaltyStamp } from "@/types/loyalty";
import {
  Cake,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  Loader2,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Send,
  Stamp,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

function isClientBirthdayToday(birthDateStr?: string | null): boolean {
  if (!birthDateStr) return false;
  const parts = birthDateStr.slice(0, 10).split("-");
  if (parts.length !== 3) return false;
  const now = new Date();
  return now.getMonth() + 1 === Number(parts[1]) && now.getDate() === Number(parts[2]);
}

function formatBirthDate(birthDateStr?: string | null): string {
  if (!birthDateStr) return "—";
  const parts = birthDateStr.slice(0, 10).split("-");
  if (parts.length !== 3) return birthDateStr;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatBirthdayText(template: string, client: LoyaltyClient): string {
  return template
    .replace(/\{prenom\}/gi, client.first_name)
    .replace(/\{nom\}/gi, client.last_name);
}

export default function LoyaltyClientsPage() {
  const [clients, setClients] = useState<LoyaltyClient[]>([]);
  const [settings, setSettings] = useState<LoyaltySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "pending" | "birthday">("all");
  const [origin, setOrigin] = useState("");

  // Add client modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addFirstName, setAddFirstName] = useState("");
  const [addLastName, setAddLastName] = useState("");
  const [addBirthDate, setAddBirthDate] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState("");

  // Profile modal
  const [selectedClient, setSelectedClient] = useState<LoyaltyClient | null>(null);
  const [profileStamps, setProfileStamps] = useState<LoyaltyStamp[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [stampBusyId, setStampBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [birthdayDraft, setBirthdayDraft] = useState("");
  const [sendingBirthday, setSendingBirthday] = useState(false);
  const [birthdayFeedback, setBirthdayFeedback] = useState<string | null>(null);
  const [copiedCardLink, setCopiedCardLink] = useState(false);

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/loyalty/clients", { cache: "no-store" });
      if (!res.ok) throw new Error("Erreur chargement clients");
      const json = await res.json();
      setClients(json.clients || []);
      setSettings(json.settings || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      const params = new URLSearchParams(window.location.search);
      const statusParam = params.get("status");
      const bdayParam = params.get("birthday");
      if (statusParam === "pending") setFilter("pending");
      if (bdayParam === "today") setFilter("birthday");
    }

    loadClients();
  }, [loadClients]);

  const openProfile = useCallback(
    async (client: LoyaltyClient) => {
      setSelectedClient(client);
      setBirthdayFeedback(null);
      setConfirmDeleteId(null);
      setBirthdayDraft(
        settings?.birthday_message
          ? formatBirthdayText(settings.birthday_message, client)
          : `Joyeux anniversaire ${client.first_name} ! 🎉`,
      );
      setProfileLoading(true);
      try {
        const res = await fetch(`/api/loyalty/clients/${client.id}`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          setSelectedClient(json.client);
          setProfileStamps(json.stamps || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setProfileLoading(false);
      }
    },
    [settings],
  );

  // Open profile automatically if ?open=id is in URL
  useEffect(() => {
    if (typeof window === "undefined" || clients.length === 0) return;
    const openId = new URLSearchParams(window.location.search).get("open");
    if (openId) {
      const target = clients.find((c) => c.id === openId);
      if (target) openProfile(target);
    }
  }, [clients, openProfile]);

  const stampsRequired = settings?.stamps_required || 10;
  const currentYear = new Date().getFullYear();

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (filter === "active" && c.status !== "active") return false;
      if (filter === "pending" && c.status !== "pending") return false;
      if (filter === "birthday" && !isClientBirthdayToday(c.birth_date)) return false;

      if (!q) return true;
      const fullName = `${c.first_name} ${c.last_name}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        c.qr_token.toLowerCase().includes(q)
      );
    });
  }, [clients, search, filter]);

  const pendingCount = useMemo(
    () => clients.filter((c) => c.status === "pending").length,
    [clients],
  );

  const birthdayCount = useMemo(
    () => clients.filter((c) => isClientBirthdayToday(c.birth_date)).length,
    [clients],
  );

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");
    setAddSubmitting(true);
    try {
      const res = await fetch("/api/loyalty/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: addFirstName,
          last_name: addLastName,
          birth_date: addBirthDate,
          phone: addPhone || null,
          email: addEmail || null,
          source: "admin",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erreur lors de la création.");

      setClients((prev) => [json.client, ...prev]);
      setShowAddModal(false);
      setAddFirstName("");
      setAddLastName("");
      setAddBirthDate("");
      setAddPhone("");
      setAddEmail("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Erreur inconnue.");
    } finally {
      setAddSubmitting(false);
    }
  };

  const handleStampAction = async (
    clientId: string,
    action: "add_stamp" | "remove_stamp" | "redeem_gift",
  ) => {
    setStampBusyId(clientId);
    try {
      const res = await fetch(`/api/loyalty/clients/${clientId}/stamps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erreur tampon");

      setClients((prev) => prev.map((c) => (c.id === clientId ? json.client : c)));
      if (selectedClient?.id === clientId) {
        setSelectedClient(json.client);
        setProfileStamps(json.stamps || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStampBusyId(null);
    }
  };

  const handleApproveClient = async (clientId: string) => {
    try {
      const res = await fetch(`/api/loyalty/clients/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "active" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setClients((prev) => prev.map((c) => (c.id === clientId ? json.client : c)));
      if (selectedClient?.id === clientId) {
        setSelectedClient(json.client);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    try {
      const res = await fetch(`/api/loyalty/clients/${clientId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erreur suppression");
      setClients((prev) => prev.filter((c) => c.id !== clientId));
      if (selectedClient?.id === clientId) setSelectedClient(null);
      setConfirmDeleteId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendBirthday = async (via: "email" | "whatsapp") => {
    if (!selectedClient) return;
    setSendingBirthday(true);
    setBirthdayFeedback(null);
    try {
      const res = await fetch(`/api/loyalty/clients/${selectedClient.id}/birthday`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ custom_message: birthdayDraft, via }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erreur d'envoi.");

      setClients((prev) =>
        prev.map((c) => (c.id === selectedClient.id ? json.client : c)),
      );
      setSelectedClient(json.client);

      if (via === "whatsapp" && json.whatsappUrl) {
        window.open(json.whatsappUrl, "_blank", "noopener,noreferrer");
        setBirthdayFeedback("WhatsApp ouvert avec le message pré-rempli et vœu marqué envoyé !");
      } else if (json.emailSent) {
        setBirthdayFeedback(`Email d'anniversaire envoyé à ${selectedClient.email} !`);
      } else if (selectedClient.email && json.emailError) {
        setBirthdayFeedback(`Erreur d'envoi email : ${json.emailError}`);
      } else {
        setBirthdayFeedback("Vœu enregistré (aucun email renseigné sur ce profil).");
      }
    } catch (err) {
      setBirthdayFeedback(err instanceof Error ? err.message : "Erreur d'envoi.");
    } finally {
      setSendingBirthday(false);
    }
  };

  const selectedCardUrl = selectedClient
    ? `${origin}/fidelite/carte/${selectedClient.qr_token}`
    : "";

  return (
    <div>
      <PageBreadCrumb pageTitle="Carte Fidélité — Clients" />
      <LoyaltyTabs />

      {/* Barre outils : Recherche + Filtres + Ajouter */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un client (nom, prénom, téléphone, email ou code QR)..."
            className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-900 outline-hidden transition focus:border-brand-400 focus:bg-white dark:border-gray-700 dark:bg-gray-950 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
              filter === "all"
                ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            Tous ({clients.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("active")}
            className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
              filter === "active"
                ? "bg-emerald-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            Actifs
          </button>
          <button
            type="button"
            onClick={() => setFilter("pending")}
            className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
              filter === "pending"
                ? "bg-amber-500 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            En attente ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("birthday")}
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium transition ${
              filter === "birthday"
                ? "bg-pink-600 text-white"
                : "bg-pink-50 text-pink-700 hover:bg-pink-100 dark:bg-pink-500/15 dark:text-pink-300"
            }`}
          >
            <Cake className="h-3.5 w-3.5" />
            Anniversaires ({birthdayCount})
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600"
          >
            <UserPlus className="h-4 w-4" />
            Ajouter un client
          </button>
        </div>
      </div>

      {/* Grille de Cards Clients */}
      {loading ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <Loader2 className="h-7 w-7 animate-spin text-brand-500" />
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center dark:border-gray-700 dark:bg-gray-900">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Aucun client trouvé avec ces critères.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredClients.map((client) => {
            const bdayToday = isClientBirthdayToday(client.birth_date);
            const sentThisYear = client.last_birthday_sent_year === currentYear;
            const progress = Math.min(100, Math.round((client.stamps_count / stampsRequired) * 100));
            const giftReady = client.stamps_count >= stampsRequired;
            const busy = stampBusyId === client.id;

            return (
              <div
                key={client.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition hover:shadow-md dark:bg-gray-900 ${
                  bdayToday
                    ? "border-pink-300 ring-2 ring-pink-500/15 dark:border-pink-500/40"
                    : "border-gray-200 dark:border-gray-800"
                }`}
              >
                <div>
                  {/* Header Card */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                        {client.first_name.charAt(0).toUpperCase()}
                        {client.last_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {client.first_name} {client.last_name}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Né(e) le {formatBirthDate(client.birth_date)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        client.status === "active"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                      }`}
                    >
                      {client.status === "active" ? "Actif" : "En attente"}
                    </span>
                  </div>

                  {/* Badges Anniversaire / Cadeau prêt */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {bdayToday && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-1 text-xs font-semibold text-pink-700 dark:bg-pink-500/20 dark:text-pink-300">
                        <Cake className="h-3.5 w-3.5" />
                        Anniversaire aujourd&apos;hui !
                      </span>
                    )}
                    {bdayToday && sentThisYear && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                        <Check className="h-3 w-3" />
                        Vœu envoyé
                      </span>
                    )}
                    {giftReady && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        <Gift className="h-3.5 w-3.5" />
                        Cadeau disponible !
                      </span>
                    )}
                  </div>

                  {/* Contact */}
                  <div className="mt-3 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                    {client.phone && <p>Tél : {client.phone}</p>}
                    {client.email && <p className="truncate">Email : {client.email}</p>}
                    <p className="font-mono text-[11px] text-gray-400">Code : {client.qr_token}</p>
                  </div>

                  {/* Progression tampons */}
                  <div className="mt-4 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-700 dark:text-gray-200">
                        {client.stamps_count} / {stampsRequired} tampons
                      </span>
                      <span className="text-gray-500 dark:text-gray-400">
                        🎁 {client.gifts_count} cadeau(x)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions rapides */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                  {client.status === "pending" ? (
                    <button
                      type="button"
                      onClick={() => handleApproveClient(client.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approuver
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStampAction(client.id, "add_stamp")}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-3 py-2 text-xs font-medium text-white transition hover:bg-brand-600 disabled:opacity-60"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Stamp className="h-3.5 w-3.5" />
                      )}
                      +1 Tampon
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openProfile(client)}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    Profil
                  </button>

                  {confirmDeleteId === client.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeleteClient(client.id)}
                        className="rounded-xl bg-error-600 px-2.5 py-2 text-xs font-medium text-white hover:bg-error-700"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-xl border border-gray-200 px-2 py-2 text-xs text-gray-500 dark:border-gray-700"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(client.id)}
                      aria-label="Supprimer le client"
                      className="rounded-xl border border-error-200 p-2 text-error-600 transition hover:bg-error-50 dark:border-error-500/30 dark:text-error-400 dark:hover:bg-error-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Ajouter un client */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Nouveau client fidélité
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Prénom *
                  </label>
                  <input
                    required
                    value={addFirstName}
                    onChange={(e) => setAddFirstName(e.target.value)}
                    placeholder="Marie"
                    className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Nom *
                  </label>
                  <input
                    required
                    value={addLastName}
                    onChange={(e) => setAddLastName(e.target.value)}
                    placeholder="Jean"
                    className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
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
                  value={addBirthDate}
                  onChange={(e) => setAddBirthDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Téléphone / WhatsApp (optionnel)
                </label>
                <input
                  value={addPhone}
                  onChange={(e) => setAddPhone(e.target.value)}
                  placeholder="+509 ..."
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Email (optionnel, pour envoi auto anniversaire)
                </label>
                <input
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="client@exemple.com"
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
              </div>

              {addError && (
                <div className="rounded-xl bg-error-50 p-3 text-xs text-error-600 dark:bg-error-500/10 dark:text-error-400">
                  {addError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 dark:border-gray-700 dark:text-gray-300"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {addSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Profil Client détaillé (format Card) */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-base font-bold text-white">
                  {selectedClient.first_name.charAt(0).toUpperCase()}
                  {selectedClient.last_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      {selectedClient.first_name} {selectedClient.last_name}
                    </h2>
                    {isClientBirthdayToday(selectedClient.birth_date) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-3 py-0.5 text-xs font-semibold text-pink-700 dark:bg-pink-500/20 dark:text-pink-300">
                        <Cake className="h-3.5 w-3.5" />
                        Anniversaire aujourd&apos;hui !
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Né(e) le {formatBirthDate(selectedClient.birth_date)} •{" "}
                    {selectedClient.phone || "Pas de tél"} •{" "}
                    {selectedClient.email || "Pas d'email"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Colonne gauche: Tampons + Anniversaire + Historique */}
              <div className="space-y-5 md:col-span-2">
                {/* Carte Tampons */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Tampons : {selectedClient.stamps_count} / {stampsRequired}
                    </span>
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      🎁 {selectedClient.gifts_count} cadeau(x) reçu(s)
                    </span>
                  </div>

                  {/* Pastilles visuelles */}
                  <div className="mb-4 grid grid-cols-5 gap-2">
                    {Array.from({ length: stampsRequired }).map((_, idx) => {
                      const filled = idx < selectedClient.stamps_count;
                      return (
                        <div
                          key={idx}
                          className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition ${
                            filled
                              ? "border-brand-500 bg-brand-500 text-white shadow-xs"
                              : "border-dashed border-gray-300 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-900"
                          }`}
                        >
                          {filled ? "✓" : idx + 1}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={stampBusyId === selectedClient.id}
                      onClick={() => handleStampAction(selectedClient.id, "add_stamp")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                    >
                      <Plus className="h-4 w-4" />
                      Mettre +1 Tampon
                    </button>
                    <button
                      type="button"
                      disabled={
                        stampBusyId === selectedClient.id || selectedClient.stamps_count <= 0
                      }
                      onClick={() => handleStampAction(selectedClient.id, "remove_stamp")}
                      className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                    >
                      <Minus className="h-3.5 w-3.5" />
                      Retirer 1
                    </button>
                    {selectedClient.stamps_count >= stampsRequired && (
                      <button
                        type="button"
                        disabled={stampBusyId === selectedClient.id}
                        onClick={() => handleStampAction(selectedClient.id, "redeem_gift")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Gift className="h-4 w-4" />
                        Valider 1 Cadeau
                      </button>
                    )}
                  </div>
                </div>

                {/* Envoi direct message d'anniversaire */}
                <div
                  className={`rounded-2xl border p-4 ${
                    isClientBirthdayToday(selectedClient.birth_date)
                      ? "border-pink-300 bg-pink-50/70 dark:border-pink-500/30 dark:bg-pink-500/10"
                      : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Cake className="h-4 w-4 text-pink-600 dark:text-pink-400" />
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Message d&apos;anniversaire
                      </h3>
                    </div>
                    {selectedClient.last_birthday_sent_year === currentYear && (
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        ✓ Envoyé en {currentYear}
                      </span>
                    )}
                  </div>

                  <textarea
                    rows={3}
                    value={birthdayDraft}
                    onChange={(e) => setBirthdayDraft(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white p-3 text-xs text-gray-900 outline-hidden focus:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={sendingBirthday || !selectedClient.email}
                      onClick={() => handleSendBirthday("email")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-pink-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sendingBirthday ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Mail className="h-3.5 w-3.5" />
                      )}
                      Envoyer par Email
                    </button>

                    {selectedClient.phone && (
                      <button
                        type="button"
                        disabled={sendingBirthday}
                        onClick={() => handleSendBirthday("whatsapp")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Envoyer sur WhatsApp
                      </button>
                    )}

                    {!selectedClient.email && !selectedClient.phone && (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                        <Send className="h-3.5 w-3.5" />
                        Ajoutez un email ou téléphone pour envoyer le message.
                      </span>
                    )}
                  </div>

                  {birthdayFeedback && (
                    <p className="mt-2 text-xs font-medium text-gray-700 dark:text-gray-200">
                      {birthdayFeedback}
                    </p>
                  )}
                </div>

                {/* Historique des tampons */}
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
                    Historique des tampons
                  </h3>
                  {profileLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                  ) : profileStamps.length === 0 ? (
                    <p className="text-xs text-gray-400">Aucun passage enregistré.</p>
                  ) : (
                    <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                      {profileStamps.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2 text-xs dark:border-gray-800"
                        >
                          <span className="font-medium text-gray-800 dark:text-gray-200">
                            {s.type === "gift_redeemed" ? "🎁 Cadeau remis" : "✓ +1 Tampon"}
                            {s.added_by ? ` (${s.added_by})` : ""}
                          </span>
                          <span className="text-gray-400">{formatDateTime(s.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Colonne droite: QR Code Carte Digitale + Suppression */}
              <div className="flex flex-col items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 p-4 text-center dark:border-gray-800 dark:bg-gray-950">
                <div className="w-full">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Carte Digitale Client
                  </p>
                  <QrCodeCanvas
                    value={selectedCardUrl}
                    size={160}
                    label={selectedClient.qr_token}
                  />
                </div>

                <div className="mt-4 w-full space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(selectedCardUrl);
                      setCopiedCardLink(true);
                      setTimeout(() => setCopiedCardLink(false), 2000);
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedCardLink ? "Lien copié !" : "Copier lien carte"}
                  </button>
                  <a
                    href={`/fidelite/carte/${selectedClient.qr_token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gray-900 px-3 py-2 text-xs font-medium text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Voir sa carte
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteClient(selectedClient.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-error-200 px-3 py-2 text-xs font-medium text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer ce client
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
