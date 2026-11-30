"use client";
import { useId, useMemo, useState } from "react";
import {
  AZURE_CATEGORIES,
  AZURE_SERVICES,
  DEFAULT_AZURE_CATEGORY,
  type AzureCategoryId,
  type AzureService,
} from "@/data/azure-services";
import { PROVIDERS } from "@/components/ui/palettes";
import { TerrazzoButton } from "@/components/ui/TerrazzoButton";
import { EstimatePanel, type EstimateItem } from "./EstimatePanel";
import { ServiceIcon } from "./ServiceIcon";

/** Azure blue for the selected category; the lighter sky blue keeps focus rings visible on the dark base. */
const ACCENT = "#0078D4";
const FOCUS_RING = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#50a8ec]";

function matches(service: AzureService, category: AzureCategoryId, query: string): boolean {
  if (!service.categories.includes(category)) return false;
  if (!query) return true;
  return service.name.toLowerCase().includes(query) || service.description.toLowerCase().includes(query);
}

export function ServiceCatalog() {
  const [category, setCategory] = useState<AzureCategoryId>(DEFAULT_AZURE_CATEGORY);
  const [query, setQuery] = useState("");
  const [estimate, setEstimate] = useState<EstimateItem[]>([]);
  /** Screen-reader confirmation, since the estimate list may be far below the clicked card. */
  const [announcement, setAnnouncement] = useState("");
  const searchId = useId();
  const headingId = useId();

  const normalizedQuery = query.trim().toLowerCase();
  const services = useMemo(
    () => AZURE_SERVICES.filter((s) => matches(s, category, normalizedQuery)),
    [category, normalizedQuery],
  );
  const categoryLabel = AZURE_CATEGORIES.find((c) => c.id === category)?.label ?? "";

  // Runs on every click of "Add to estimate", even one that restarts a running sweep,
  // so the same service can be added several times (as in the Azure calculator).
  const handleSelectService = (service: AzureService) => {
    // TODO: open the service's configuration panel once it exists.
    setEstimate((items) => [...items, { key: crypto.randomUUID(), service }]);
    setAnnouncement(`${service.name} added to estimate`);
  };

  const handleRemove = (key: string) => setEstimate((items) => items.filter((item) => item.key !== key));

  // The copy goes right after the original, as in the Azure calculator.
  const handleDuplicate = (key: string) =>
    setEstimate((items) =>
      items.flatMap((item) => (item.key === key ? [item, { key: crypto.randomUUID(), service: item.service }] : [item])),
    );

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:py-12">
      <h1 className="text-3xl font-medium tracking-tight text-[#f3ecdf] sm:text-4xl">
        Azure services
      </h1>
      <p className="mt-2 text-zinc-400">Pick the services you want to configure.</p>

      {/* Search */}
      <div className="mt-8">
        <label htmlFor={searchId} className="mb-2 block text-sm font-medium text-[#f3ecdf]">
          Search products
        </label>
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Virtual Machines, database, Kubernetes"
          autoComplete="off"
          className={`input input-lg w-full rounded-none border-2 border-[#f3ecdf]/30 bg-zinc-900 text-[#f3ecdf] shadow-none placeholder:text-zinc-500 focus:border-[#50a8ec] focus:outline-none focus-visible:border-[#50a8ec] ${FOCUS_RING}`}
        />
      </div>

      <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-start">
        {/* Categories: a horizontal scroll strip on mobile, a sidebar from md up. */}
        <nav aria-label="Service categories" className="-mx-4 shrink-0 sm:-mx-6 md:mx-0 md:w-60">
          {/* Vertical padding keeps focus rings from being clipped by the scroll container. */}
          <ul className="flex gap-1 overflow-x-auto px-4 pt-1.5 pb-3 sm:px-6 md:flex-col md:gap-px md:overflow-visible md:p-0">

            {AZURE_CATEGORIES.map(({ id, label }) => {
              const selected = id === category;
              return (
                <li key={id} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCategory(id)}
                    style={selected ? { backgroundColor: ACCENT, color: "#ffffff" } : undefined}
                    className={`btn btn-sm relative h-auto min-h-10 w-full justify-start whitespace-nowrap rounded-none border-0 px-4 text-left text-sm shadow-none focus-visible:z-10 md:whitespace-normal ${FOCUS_RING} ${
                      selected
                        ? "font-medium"
                        : "bg-zinc-800 font-normal text-[#f3ecdf]/85 hover:bg-zinc-700 hover:text-[#f3ecdf]"
                    }`}
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Service grid */}
        <section aria-labelledby={headingId} className="min-w-0 flex-1">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id={headingId} className="text-lg font-medium text-[#f3ecdf]">
              {categoryLabel}
            </h2>
            <p className="text-sm text-zinc-400" aria-live="polite">
              {services.length} {services.length === 1 ? "service" : "services"}
            </p>
          </div>

          {services.length === 0 ? (
            <p className="border border-dashed border-white/15 px-6 py-12 text-center text-zinc-400">
              No services found
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {services.map((service) => (
                <li key={service.id} className="flex">
                  <article className="flex w-full flex-col gap-4 border border-white/10 bg-zinc-900 p-4 transition-colors hover:border-[#f3ecdf]/50 hover:bg-zinc-800/70 focus-within:border-[#f3ecdf]/50">
                    <div className="flex items-start gap-4">
                      <ServiceIcon name={service.name} />
                      <div className="min-w-0">
                        <h3 className="font-medium text-[#f3ecdf]">{service.name}</h3>
                        <p className="mt-1 line-clamp-2 text-sm text-zinc-400" title={service.description}>
                          {service.description}
                        </p>
                      </div>
                    </div>
                    {/* mt-auto pins the button to the bottom, so buttons line up across a row. */}
                    <TerrazzoButton
                      size="sm"
                      variant="subtle"
                      repeatable
                      stones={PROVIDERS.azure.stones}
                      onPress={() => handleSelectService(service)}
                      aria-label={`Add ${service.name} to estimate`}
                      className="mt-auto self-start [--tz-focus:#50a8ec]"
                    >
                      Add to estimate
                    </TerrazzoButton>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {estimate.length > 0 && (
        <EstimatePanel
          items={estimate}
          monthlyTotal={null}
          onRemove={handleRemove}
          onDuplicate={handleDuplicate}
          onClear={() => setEstimate([])}
        />
      )}
    </main>
  );
}
