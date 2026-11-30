"use client";
import { PROVIDER_IDS, PROVIDERS, type ProviderId } from "./palettes";

type CloudProviderSwitcherProps = {
  value: ProviderId | null;
  onChange: (provider: ProviderId) => void;
  className?: string;
};

/**
 * Toggle group: at most one provider is pressed. Native buttons with
 * aria-pressed, so Tab / Enter / Space work without extra key handling.
 */
export function CloudProviderSwitcher({ value, onChange, className = "" }: CloudProviderSwitcherProps) {
  return (
    <div role="group" aria-label="Cloud provider" className={`flex ${className}`}>
      {PROVIDER_IDS.map((id, i) => {
        const { label, accent, accentText } = PROVIDERS[id];
        const selected = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => !selected && onChange(id)}
            style={selected ? { backgroundColor: accent, borderColor: accent, color: accentText } : undefined}
            className={`btn relative min-w-28 rounded-none border-2 shadow-none focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#e0b54a] ${
              i > 0 ? "-ml-0.5" : ""
            } ${
              selected
                ? "z-[1] font-bold"
                : "font-medium border-[#f3ecdf]/60 bg-transparent text-[#f3ecdf]/80 hover:border-[#f3ecdf] hover:bg-[#f3ecdf]/10 hover:text-[#f3ecdf]"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
