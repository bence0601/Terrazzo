"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloudProviderSwitcher } from "@/components/ui/CloudProviderSwitcher";
import { stonesFor, type ProviderId } from "@/components/ui/palettes";
import { TerrazzoButton } from "@/components/ui/TerrazzoButton";
import { TerrazzoNavbar } from "@/components/ui/TerrazzoNavbar";

export default function Home() {
  // null = nothing selected yet: the original multicolour terrazzo.
  const [provider, setProvider] = useState<ProviderId | null>(null);
  const router = useRouter();

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <TerrazzoNavbar provider={provider} />

      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <section className="flex max-w-2xl flex-col items-center text-center">
          <h1 className="font-display text-6xl font-normal tracking-tight text-[#f3ecdf] sm:text-8xl">
            Terrazzo
          </h1>
          <p className="mt-6 max-w-xl text-base text-zinc-400 sm:text-lg">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
            incididunt ut labore et dolore magna aliqua.
          </p>
          <CloudProviderSwitcher className="mt-10" value={provider} onChange={setProvider} />
          {/* Keyed by provider: a new palette remounts the button back to its pre-click state, without animating. */}
          <TerrazzoButton
            key={provider ?? "default"}
            className="mt-4"
            stones={stonesFor(provider)}
            aria-describedby={provider ? undefined : "provider-hint"}
            // No provider chosen yet: default to Azure.
            onLaid={() => router.push(`/${provider ?? "azure"}`)}
          >
            Start Building
          </TerrazzoButton>
          {/* Kept in the layout once hidden, so the centred section doesn't jump. */}
          <p id="provider-hint" className={`mt-3 text-sm text-zinc-400 ${provider ? "invisible" : ""}`}>
            No provider chosen: you&apos;ll start with Azure.
          </p>
        </section>
      </main>
    </div>
  );
}
