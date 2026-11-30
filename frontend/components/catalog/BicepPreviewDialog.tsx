"use client";
import { useEffect, useId, useRef, useState } from "react";

const FOCUS_RING = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#50a8ec]";
const OUTLINE_BUTTON = `btn btn-sm rounded-none border border-[#f3ecdf]/40 bg-transparent font-medium text-[#f3ecdf] shadow-none hover:border-[#f3ecdf] hover:bg-[#f3ecdf]/10 disabled:border-[#f3ecdf]/15 disabled:bg-transparent disabled:text-zinc-500 ${FOCUS_RING}`;

type BicepPreviewDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Generated Bicep template; empty until generation exists. */
  code: string;
  fileName?: string;
};

/**
 * Lets the user review the Bicep template before it is deployed.
 * A native <dialog> shown with showModal(), so focus trapping, Esc and the backdrop come for free.
 */
export function BicepPreviewDialog({ open, onClose, code, fileName = "main.bicep" }: BicepPreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [copied, setCopied] = useState(false);
  const hasCode = code.trim().length > 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked (e.g. insecure context): the code is still selectable by hand.
    }
  };

  // TODO: start the deployment once the template and the required configuration exist.
  const handleDeploy = () => {};

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="modal"
    >
      <div className="modal-box flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-3xl flex-col gap-4 rounded-none border border-white/10 bg-zinc-900 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-xl font-medium text-[#f3ecdf]">
              Review Bicep template
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Check the infrastructure code that will be deployed to your Azure subscription.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`btn btn-square btn-sm shrink-0 rounded-none border-0 bg-transparent text-zinc-400 shadow-none hover:bg-zinc-800 hover:text-[#f3ecdf] ${FOCUS_RING}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden="true" className="size-4">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {/* Code viewer */}
        <div className="flex min-h-0 flex-1 flex-col border border-white/10 bg-zinc-950">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
            <span className="font-mono text-xs text-zinc-400">{fileName}</span>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!hasCode}
              className={`text-xs text-zinc-400 underline-offset-4 hover:text-[#f3ecdf] hover:underline disabled:cursor-not-allowed disabled:text-zinc-600 disabled:no-underline ${FOCUS_RING}`}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          {hasCode ? (
            <pre
              tabIndex={0}
              aria-label={`${fileName} contents`}
              className={`min-h-48 flex-1 overflow-auto p-4 font-mono text-sm leading-relaxed text-[#f3ecdf] ${FOCUS_RING}`}
            >
              <code>{code}</code>
            </pre>
          ) : (
            <p className="flex min-h-48 flex-1 items-center justify-center px-6 py-12 text-center text-sm text-zinc-500">
              The Bicep template will appear here once your services are configured.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={onClose} className={OUTLINE_BUTTON}>
            Cancel
          </button>
          <button type="button" onClick={handleDeploy} disabled={!hasCode} className={OUTLINE_BUTTON}>
            Deploy
          </button>
        </div>
      </div>
      {/* Clicking the backdrop closes the dialog. */}
      <form method="dialog" className="modal-backdrop bg-black/60">
        <button type="submit" tabIndex={-1}>
          Close
        </button>
      </form>
    </dialog>
  );
}
