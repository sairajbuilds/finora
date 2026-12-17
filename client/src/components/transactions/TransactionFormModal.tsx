import { useState, type FormEvent } from "react";
import { X, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { format } from "date-fns";

import type {
  Transaction,
  TransactionPayload,
  TransactionType,
} from "../../types/transactions";

interface TransactionFormModalProps {
  transaction?: Transaction | null;
  onClose: () => void;
  onSubmit: (data: TransactionPayload) => Promise<void>;
  isSaving: boolean;
}

const incomeCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gift",
  "Other Income",
];

const expenseCategories = [
  "Food",
  "Transportation",
  "Shopping",
  "Housing",
  "Bills",
  "Entertainment",
  "Healthcare",
  "Education",
  "Travel",
  "Other Expense",
];

export default function TransactionFormModal({
  transaction,
  onClose,
  onSubmit,
  isSaving,
}: TransactionFormModalProps) {
  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? "expense"
  );
  const [title, setTitle] = useState(transaction?.title ?? "");
  const [amount, setAmount] = useState(
    transaction ? String(transaction.amount) : ""
  );
  const [category, setCategory] = useState(
    transaction?.category ?? ""
  );
  const [description, setDescription] = useState(
    transaction?.description ?? ""
  );
  const [error, setError] = useState("");
  const [date, setDate] = useState(
    transaction
      ? format(new Date(transaction.date), "yyyy-MM-dd")
      : format(new Date(), "yyyy-MM-dd")
  );

  const categories =
    type === "income" ? incomeCategories : expenseCategories;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const parsedAmount = Number(amount);
    if (title.trim().length < 2) {
      setError("Enter a title with at least 2 characters.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Enter a valid amount greater than ₹0.");
      return;
    }
    if (Math.round(parsedAmount * 100) !== parsedAmount * 100) {
      setError("Amount can have a maximum of 2 decimal places.");
      return;
    }
    if (!category.trim()) {
      setError("Choose or enter a category.");
      return;
    }

    await onSubmit({
      type,
      title: title.trim(),
      amount: parsedAmount,
      category: category.trim(),
      description: description.trim() || undefined,
      date: new Date(`${date}T12:00:00`).toISOString(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              {transaction ? "Edit transaction" : "Add transaction"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {transaction
                ? "Update your transaction details."
                : "Record your income or an expense."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </p>
          )}
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Transaction type
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setType("income");
                  setCategory("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  type === "income"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                <ArrowDownLeft size={18} />
                Income
              </button>

              <button
                type="button"
                onClick={() => {
                  setType("expense");
                  setCategory("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  type === "expense"
                    ? "border-rose-300 bg-rose-50 text-rose-700"
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                <ArrowUpRight size={18} />
                Expense
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="transaction-title"
              className="mb-2 block text-sm font-medium text-zinc-700"
            >
              Title
            </label>
            <input
              id="transaction-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Monthly salary"
              minLength={2}
              maxLength={100}
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
            />
          </div>

          <div>
            <label
              htmlFor="transaction-amount"
              className="mb-2 block text-sm font-medium text-zinc-700"
            >
              Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">
                ₹
              </span>
              <input
                id="transaction-amount"
                type="number"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                min="0.01"
                step="0.01"
                required
                className="w-full rounded-xl border border-zinc-200 py-3 pl-9 pr-4 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="transaction-category"
              className="mb-2 block text-sm font-medium text-zinc-700"
            >
              Category
            </label>
            <input
              id="transaction-category"
              list="transaction-categories"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="Choose or enter a category"
              maxLength={40}
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
            />
            <datalist id="transaction-categories">
              {categories.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="transaction-date"
              className="mb-2 block text-sm font-medium text-zinc-700"
            >
              Date
            </label>
            <input
              id="transaction-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
            />
          </div>

          <div>
            <label
              htmlFor="transaction-description"
              className="mb-2 block text-sm font-medium text-zinc-700"
            >
              Description <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              id="transaction-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add any additional details..."
              rows={3}
              maxLength={500}
              className="w-full resize-none rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
            />
          </div>

          <div className="flex gap-3 border-t border-zinc-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 rounded-xl border border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving
                ? "Saving..."
                : transaction
                  ? "Save changes"
                  : "Add transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}