export function formatManualCardCode(token: string) {
  const match = /^CF-([A-F0-9]{10}|[A-F0-9]{32})$/i.exec(token);
  if (!match) return null;

  const digits = match[1].toUpperCase();
  if (digits.length === 10) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}`;
}

export function parseManualCardCode(value: string) {
  const code = value.replace(/[\s-]/g, "").toUpperCase();
  return /^(?:[A-F0-9]{10}|[A-F0-9]{12})$/.test(code) ? code : null;
}
