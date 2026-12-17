import { useEffect, useState, type FormEvent } from "react";
import { X, Target } from "lucide-react";
import { format } from "date-fns";
import type { GoalPayload, SavingsGoal } from "../../types/goals";

interface GoalFormModalProps {
  goal?: SavingsGoal | null;
  onClose: () => void;
  onSubmit: (payload: GoalPayload) => Promise<void>;
  isSaving: boolean;
}

export default function GoalFormModal({
  goal,
  onClose,
  onSubmit,
  isSaving,
}: GoalFormModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (goal) {
      setName(goal.name);
      setDescription(goal.description ?? "");
      setTargetAmount(String(goal.targetAmount));
      setDeadline(
        goal.deadline ? format(new Date(goal.deadline), "yyyy-MM-dd") : ""
      );
    }
  }, [goal]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const amount = Number(targetAmount);

    if (!name.trim() || name.trim().length < 2) {
      setError("Please enter a goal name with at least 2 characters.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid target amount.");
      return;
    }

    if (Math.round(amount * 100) !== amount * 100) {
      setError("Amount can have a maximum of 2 decimal places.");
      return;
    }

    if (goal && amount <= goal.currentAmount) {
      setError("Target amount must be greater than your current savings.");
      return;
    }

    await onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      targetAmount: amount,
      deadline: deadline
        ? new Date(`${deadline}T12:00:00`).toISOString()
        : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
              <Target size={21} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                {goal ? "Edit savings goal" : "Create a savings goal"}
              </h2>
              <p className="text-sm text-zinc-500">
                {goal
                  ? "Update your savings target."
                  : "Give your money something to work towards."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Goal name
            </label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. New MacBook, Emergency Fund"
              maxLength={100}
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Description <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What are you saving for?"
              maxLength={500}
              rows={3}
              className="w-full resize-none rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Target amount
            </label>
            <div className="flex items-center rounded-xl border border-zinc-200 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
              <span className="border-r border-zinc-200 px-4 py-3 text-sm text-zinc-500">
                ₹
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={targetAmount}
                onChange={(event) => setTargetAmount(event.target.value)}
                placeholder="50000"
                required
                className="w-full rounded-r-xl px-4 py-3 text-sm outline-none"
              />
            </div>
            {goal && (
              <p className="mt-1.5 text-xs text-zinc-500">
                Current savings: ₹
                {goal.currentAmount.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Target date <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
              min={format(new Date(), "yyyy-MM-dd")}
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
              className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving
                ? "Saving..."
                : goal
                  ? "Save changes"
                  : "Create goal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}