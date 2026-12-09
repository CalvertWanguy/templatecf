"use client";

export default function LogoutButton() {
  return (
    <button type="button" className="min-h-11 rounded-lg border px-3 py-2 hover:bg-gray-50" onClick={async () => {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      if (response.ok) window.location.assign("/connexion");
    }}>
      Déconnexion
    </button>
  );
}
