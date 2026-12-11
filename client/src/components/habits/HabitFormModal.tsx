import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

import type {
  Habit,
  HabitFrequency,
  HabitPayload,
} from "../../types/habits";

interface HabitFormModalProps {
  habit?: Habit | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: HabitPayload) => Promise<void>;
}

export default function HabitFormModal({
  habit,
  isSaving,
  onClose,
  onSubmit,
}: HabitFormModalProps) {
  const [name, setName] = useState(habit?.name ?? "");
  const [description, setDescription] = useState(habit?.description ?? "");
  const [frequency, setFrequency] = useState<HabitFrequency>(
    habit?.frequency ?? "daily"
  );
  const [targetAmount, setTargetAmount] = useState(
    habit?.targetAmount !== undefined ? String(habit.targetAmount) : ""
  );
  const [reminderTime, setReminderTime] = useState(
    habit?.reminderTime ?? ""
  );
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Habit name must contain at least 2 characters.");
      return;
    }

    const parsedTarget = targetAmount.trim()
      ? Number(targetAmount)
      : undefined;

    if (
      parsedTarget !== undefined &&
      (!Number.isFinite(parsedTarget) || parsedTarget < 0)
    ) {
      setError("Please enter a valid non-negative target.");
      return;
    }

    const payload: HabitPayload = {
      name: name.trim(),
      description: description.trim(),
      frequency,
      reminderTime: reminderTime || null,
      ...(parsedTarget !== undefined
        ? { targetAmount: parsedTarget }
        : {}),
    };

    await onSubmit(payload);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              {habit ? "Edit habit" : "Create a habit"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Build a consistent financial routine.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Habit name
            </label>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Track daily expenses"
              minLength={2}
              maxLength={100}
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Description <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What do you want to achieve?"
              rows={3}
              maxLength={500}
              className="w-full resize-none rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Frequency
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(["daily", "weekly", "monthly"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFrequency(option)}
                  className={`rounded-xl border px-3 py-3 text-sm font-medium capitalize transition ${
                    frequency === option
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Target <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={targetAmount}
              onChange={(event) => setTargetAmount(event.target.value)}
              placeholder="e.g. 10000"
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <p className="mt-1.5 text-xs text-zinc-400">
              Add a numerical target if your habit has one.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Reminder time <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              type="time"
              value={reminderTime}
              onChange={(event) => setReminderTime(event.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <p className="mt-1.5 text-xs text-zinc-400">
              Finora reminds you while the Habits page is open. Uses your device's local time.
            </p>
            {reminderTime && (
              <button
                type="button"
                onClick={() => setReminderTime("")}
                className="mt-2 text-xs font-medium text-red-600 hover:underline"
              >
                Remove reminder
              </button>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-zinc-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving
                ? "Saving..."
                : habit
                  ? "Save changes"
                  : "Create habit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}