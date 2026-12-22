/**
 * Inisial avatar dari nama pengguna, mis. "raka.dewi" → "RD". Tanpa nama → "?".
 * @param {string|null|undefined} name
 * @returns {string}
 */
export function toInitials(name) {
  // Keterangan dalam kurung (mis. "(SIM)") dan tanda baca bukan bagian nama: "Budi (SIM)" → "B".
  const words = (name ?? '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/[^A-Za-z0-9\u00C0-\u024F]+/)
    .filter(Boolean);
  return (
    words
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join('') || '?'
  );
}
