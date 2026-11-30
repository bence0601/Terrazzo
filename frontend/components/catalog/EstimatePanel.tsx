"use client";
import { useId, useRef, useState } from "react";
import type { AzureService } from "@/data/azure-services";
import { PROVIDERS } from "@/components/ui/palettes";
import { TerrazzoButton } from "@/components/ui/TerrazzoButton";
import { BicepPreviewDialog } from "./BicepPreviewDialog";
import { ServiceIcon } from "./ServiceIcon";

const FOCUS_RING = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#50a8ec]";
const OUTLINE_BUTTON = `btn btn-sm rounded-none border border-[#f3ecdf]/40 bg-transparent font-medium text-[#f3ecdf] shadow-none hover:border-[#f3ecdf] hover:bg-[#f3ecdf]/10 ${FOCUS_RING}`;
const ICON_BUTTON = `btn btn-square btn-sm rounded-none border-0 bg-transparent text-zinc-400 shadow-none hover:bg-zinc-800 hover:text-[#f3ecdf] ${FOCUS_RING}`;

/** One line of the estimate. `key` is unique per line, so the same service can be added several times. */
export type EstimateItem = {
  key: string;
  service: AzureService;
};

type EstimatePanelProps = {
  items: readonly EstimateItem[];
  /** Estimated monthly total in USD; null until pricing is calculated. */
  monthlyTotal: number | null;
  onRemove: (key: string) => void;
  onDuplicate: (key: string) => void;
  onClear: () => void;
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function formatCost(value: number | null): string {
  return value === null ? "—" : usd.format(value);
}

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="square" aria-hidden="true" className="size-4">
      <path d={path} />
    </svg>
  );
}

const ICONS = {
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  copy: "M8 8h12v12H8zM4 16V4h12",
  save: "M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6",
  share: "M12 3v12M7 8l5-5 5 5M5 13v7h14v-7",
  download: "M12 3v12M7 10l5 5 5-5M5 20h14",
};

export function EstimatePanel({ items, monthlyTotal, onRemove, onDuplicate, onClear }: EstimatePanelProps) {
  const headingId = useId();
  const deployNoteId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [bicepOpen, setBicepOpen] = useState(false);

  // The removed row's button disappears, so move focus somewhere stable instead of losing it.
  const handleRemove = (key: string) => {
    onRemove(key);
    headingRef.current?.focus();
  };

  // TODO: persist the estimate (account or local draft).
  const handleSave = () => {};
  // TODO: create a shareable link for the estimate.
  const handleShare = () => {};
  // TODO: generate and download the Terraform template for `items`.
  const handleDownloadTerraform = () => {};
  // TODO: generate the Bicep template for `items`.
  const bicepCode = "";

  return (
    <section aria-labelledby={headingId} className="mt-12 border-t border-white/10 pt-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-medium tracking-tight text-[#f3ecdf] focus:outline-none"
        >
          Your estimate
        </h2>
        <div className="flex items-baseline gap-4">
          <p className="text-sm text-zinc-400">
            {items.length} {items.length === 1 ? "service" : "services"}
          </p>
          <button type="button" onClick={onClear} className={`text-sm text-zinc-400 underline-offset-4 hover:text-[#f3ecdf] hover:underline ${FOCUS_RING}`}>
            Clear all
          </button>
        </div>
      </div>

      {/* Selected services */}
      <ul className="flex flex-col gap-px border border-white/10 bg-white/10">
        {items.map(({ key, service }) => (
          <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-3 bg-zinc-900 p-4 sm:flex-nowrap">
            <ServiceIcon name={service.name} className="size-10" />
            <div className="min-w-0 flex-1 basis-48">
              <h3 className="font-medium text-[#f3ecdf]">{service.name}</h3>
              <p className="mt-0.5 truncate text-sm text-zinc-400" title={service.description}>
                {service.description}
              </p>
            </div>
            <div className="ml-14 text-left sm:ml-0 sm:text-right">
              <p className="text-xs tracking-wide text-zinc-500 uppercase">Monthly</p>
              <p className="font-medium text-[#f3ecdf] tabular-nums">{formatCost(null)}</p>
            </div>
            <div className="ml-auto flex shrink-0 gap-1">
              <button type="button" onClick={() => onDuplicate(key)} className={ICON_BUTTON} aria-label={`Duplicate ${service.name}`} title="Duplicate">
                <Icon path={ICONS.copy} />
              </button>
              <button type="button" onClick={() => handleRemove(key)} className={ICON_BUTTON} aria-label={`Remove ${service.name}`} title="Remove">
                <Icon path={ICONS.trash} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Total + save / share */}
      <div className="mt-4 flex flex-col gap-4 border border-white/10 bg-zinc-900 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-zinc-400">Estimated monthly cost</p>
          <p className="mt-1 text-3xl font-medium tracking-tight text-[#f3ecdf] tabular-nums">
            {formatCost(monthlyTotal)}
          </p>
          {monthlyTotal === null && (
            <p className="mt-1 text-sm text-zinc-500">Calculated once your services are configured.</p>
          )}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleSave} className={OUTLINE_BUTTON}>
            <Icon path={ICONS.save} />
            Save
          </button>
          <button type="button" onClick={handleShare} className={OUTLINE_BUTTON}>
            <Icon path={ICONS.share} />
            Share
          </button>
        </div>
      </div>

      {/* Next steps */}
      <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
        <article className="flex flex-col gap-4 border border-white/10 bg-zinc-900 p-5">
          <div>
            <h3 className="text-lg font-medium text-[#f3ecdf]">Download Terraform template</h3>
            <p className="mt-1 text-sm text-zinc-400">
              If you&apos;re an experienced developer, or want the custom experience, you can download the
              Terraform template for your configuration.
            </p>
          </div>
          <button type="button" onClick={handleDownloadTerraform} className={`${OUTLINE_BUTTON} mt-auto self-start`}>
            <Icon path={ICONS.download} />
            Download template
          </button>
        </article>

        <article className="flex flex-col gap-4 border border-white/10 bg-zinc-900 p-5">
          <div>
            <h3 className="text-lg font-medium text-[#f3ecdf]">Deploy to Azure</h3>
            <p className="mt-1 text-sm text-zinc-400">
              Let Terrazzo deploy this configuration to your Azure subscription. You can review the
              Bicep template before anything is deployed.
            </p>
          </div>
          <div className="mt-auto flex flex-col items-start gap-2">
            <TerrazzoButton
              size="sm"
              repeatable
              stones={PROVIDERS.azure.stones}
              // Opens once the terrazzo is laid, so the sweep is not hidden behind the dialog.
              onLaid={() => setBicepOpen(true)}
              aria-describedby={deployNoteId}
              className="[--tz-focus:#50a8ec]"
            >
              Deploy to Azure
            </TerrazzoButton>
            <p id={deployNoteId} className="text-sm text-zinc-500">
              Required further configuration.
            </p>
          </div>
        </article>
      </div>

      <BicepPreviewDialog open={bicepOpen} onClose={() => setBicepOpen(false)} code={bicepCode} />
    </section>
  );
}
