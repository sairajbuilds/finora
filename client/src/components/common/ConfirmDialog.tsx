import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";

interface Confirmation {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
}

export function useConfirmDialog() {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const requestConfirmation = (next: Confirmation) => setConfirmation(next);

  const confirmDialog = confirmation ? (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" role="presentation">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600"><AlertTriangle size={20} /></div>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-dialog-title" className="text-lg font-semibold text-zinc-900">{confirmation.title}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-600">{confirmation.message}</p>
          </div>
          <button type="button" onClick={() => setConfirmation(null)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100" aria-label="Close confirmation"><X size={18} /></button>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={() => setConfirmation(null)} className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Cancel</button>
          <button type="button" onClick={async () => { const action = confirmation.onConfirm; setConfirmation(null); await action(); }} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700">{confirmation.confirmLabel}</button>
        </div>
      </section>
    </div>
  ) : null;

  return { requestConfirmation, confirmDialog };
}
