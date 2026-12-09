"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { LoyaltyClient } from "@/types/loyalty";

export default function DeleteLoyaltyClientDialog({
  client,
  onCancel,
  onDeleted,
}: {
  client: LoyaltyClient;
  onCancel: () => void;
  onDeleted: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    const password = new FormData(form).get("password");
    form.reset();
    setError("");
    setBusy(true);

    try {
      const response = await fetch(`/api/loyalty/clients/${client.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error || "Impossible de supprimer le profil.");
        return;
      }
      onDeleted(client.id);
    } catch {
      setError("Impossible de confirmer la suppression. Réessayez dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="delete-client-title"
      className="m-auto w-[calc(100%-1.5rem)] max-h-[calc(100dvh-1.5rem)] max-w-sm overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 text-gray-900 shadow-xl backdrop:bg-slate-950/50"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id="delete-client-title" className="text-lg font-semibold">Supprimer le profil</h2>
      <p className="mt-2 text-sm [overflow-wrap:anywhere] text-gray-600">
        La suppression du profil de {client.first_name} {client.last_name} est définitive.
      </p>
      <form className="mt-4 grid gap-4" onSubmit={confirm}>
        <label className="grid gap-2 text-sm font-medium">
          Mot de passe administrateur
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            disabled={busy}
            className="min-h-11 w-full rounded-xl border border-gray-300 px-3 py-2 text-base"
          />
        </label>
        {error && <p role="alert" className="text-sm text-error-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" disabled={busy} onClick={onCancel} className="min-h-11 rounded-xl border border-gray-200 px-4 text-sm">
            Annuler
          </button>
          <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-error-600 px-4 text-sm font-semibold text-white hover:bg-error-700 disabled:opacity-60">
            {busy ? "Vérification…" : "Supprimer le profil"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
