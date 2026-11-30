/** Two-letter placeholder icon, e.g. "Azure Cosmos DB" → "CD", "Batch" → "BA". */
function initials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, "")
    .replace(/^(Azure|Microsoft)( AI)? /, "")
    .split(/[\s-]+/)
    .filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}

/** Square placeholder tile with the service's initials; decorative, the name is always shown next to it. */
export function ServiceIcon({ name, className = "size-11" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center bg-zinc-700 text-sm font-medium tracking-wide text-[#f3ecdf] ${className}`}
    >
      {initials(name)}
    </span>
  );
}
