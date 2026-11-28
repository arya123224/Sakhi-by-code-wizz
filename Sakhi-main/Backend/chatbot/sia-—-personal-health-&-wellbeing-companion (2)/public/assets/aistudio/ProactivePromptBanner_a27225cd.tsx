import React from 'react';
import { X } from 'lucide-react';

interface ProactivePromptBannerProps {
  visible: boolean;
  onUpdateCycle: () => void;
  onDismiss: () => void;
}

export function ProactivePromptBanner({
  visible,
  onUpdateCycle,
  onDismiss,
}: ProactivePromptBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Optional in-app check-in"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#F3F1ED] px-4 py-3 text-sm text-[#292524]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[#1C1917]">In-app check-in:</span>
          <span>Would you like to add a cycle or sleep note for today?</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onUpdateCycle}
            className="rounded-lg bg-white border border-stone-300 px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            Open Cycle &amp; Logs
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss in-app check-in"
            className="inline-flex items-center justify-center rounded-lg p-1.5 text-[#6B6560] hover:bg-stone-200/70 hover:text-[#1C1917] min-h-[36px] min-w-[36px]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
