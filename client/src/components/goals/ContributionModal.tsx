import { useState, type FormEvent } from "react";
import { ArrowDownToLine, X } from "lucide-react";
import type { SavingsGoal, ContributionPayload } from "../../types/goals";

interface ContributionModalProps {
  goal: SavingsGoal;
  onClose: () => void;
  onSubmit: (payload: ContributionPayload) => Promise<void>;
  isSaving: boolean;
}

const currency = (amount: number) =>
  amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function ContributionModal({
  goal,
  onClose,
  onSubmit,
  isSaving,
}: ContributionModalProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid contribution amount.");
      return;
    }

    if (Math.round(value * 100) !== value * 100) {
      setError("Amount can have a maximum of 2 decimal places.");
      return;
    }

    await onSubmit({
      amount: value,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              Add contribution
            </h2>
            <p className="mt-0.5 text-sm text-zinc-500">{goal.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="rounded-xl bg-violet-50 p-4">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-600">Already saved</span>
              <span className="font-semibold text-zinc-900">
                ₹{currency(goal.currentAmount)}
              </span>
            </div>
            <div className="mt-2 flex justify-between text-sm">
              <span className="text-zinc-600">Remaining</span>
              <span className="font-semibold text-violet-700">
                ₹{currency(goal.remainingAmount)}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Contribution amount
            </label>
            <div className="flex items-center rounded-xl border border-zinc-200 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
              <span className="border-r border-zinc-200 px-4 py-3 text-sm text-zinc-500">
                ₹
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                max={goal.remainingAmount}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="1000"
                required
                autoFocus
                className="w-full rounded-r-xl px-4 py-3 text-sm outline-none"
              />
            </div>
            <p className="mt-1.5 text-xs text-zinc-500">
              You can contribute more than the remaining amount. The goal will
              be marked completed when its target is reached.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Note <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={300}
              placeholder="e.g. Monthly savings"
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
            >
              <ArrowDownToLine size={16} />
              {isSaving ? "Adding..." : "Add contribution"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}