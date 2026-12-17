import { useEffect, useState, type FormEvent } from "react";
import { Landmark, X } from "lucide-react";
import type {
  Holding,
  HoldingCategory,
  HoldingPayload,
  HoldingType,
} from "../../types/wealth";

interface HoldingFormModalProps {
  holding?: Holding | null;
  initialType: HoldingType;
  onClose: () => void;
  onSubmit: (payload: HoldingPayload) => Promise<void>;
  isSaving: boolean;
}

const assetCategories: { value: HoldingCategory; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bank_account", label: "Bank account" },
  { value: "investment", label: "Investment" },
  { value: "property", label: "Property" },
  { value: "vehicle", label: "Vehicle" },
  { value: "other_asset", label: "Other asset" },
];

const liabilityCategories: { value: HoldingCategory; label: string }[] = [
  { value: "loan", label: "Loan" },
  { value: "credit_card", label: "Credit card" },
  { value: "other_liability", label: "Other liability" },
];

export default function HoldingFormModal({
  holding,
  initialType,
  onClose,
  onSubmit,
  isSaving,
}: HoldingFormModalProps) {
  const [type, setType] = useState<HoldingType>(initialType);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<HoldingCategory>("cash");
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const categories =
    type === "asset" ? assetCategories : liabilityCategories;

  useEffect(() => {
    if (holding) {
      setType(holding.type);
      setName(holding.name);
      setCategory(holding.category);
      setValue(String(holding.value));
      setDescription(holding.description ?? "");
    } else {
      const defaultCategory =
        initialType === "asset" ? "cash" : "loan";

      setType(initialType);
      setCategory(defaultCategory);
    }
  }, [holding, initialType]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const amount = Number(value);

    if (name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!Number.isFinite(amount) || amount < 0) {
      setError("Enter a valid non-negative amount.");
      return;
    }

    if (Math.round(amount * 100) !== amount * 100) {
      setError("Amount can have a maximum of 2 decimal places.");
      return;
    }

    await onSubmit({
      name: name.trim(),
      type,
      category,
      value: amount,
      description: description.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
              <Landmark size={21} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                {holding ? "Edit holding" : "Add holding"}
              </h2>
              <p className="text-sm text-zinc-500">
                {holding
                  ? "Update your financial holding."
                  : "Add an asset or liability to your portfolio."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-5 p-6">
          {!holding && (
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-700">
                Holding type
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setType("asset");
                    setCategory("cash");
                  }}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                    type === "asset"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  Asset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setType("liability");
                    setCategory("loan");
                  }}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                    type === "liability"
                      ? "border-red-300 bg-red-50 text-red-700"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  Liability
                </button>
              </div>
            </div>
          )}

          {holding && (
            <div className="rounded-xl bg-zinc-50 px-4 py-3">
              <p className="text-xs text-zinc-500">Holding type</p>
              <p className="mt-1 text-sm font-semibold capitalize text-zinc-800">
                {type}
              </p>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Name
            </label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={
                type === "asset"
                  ? "e.g. Savings Account, Mutual Funds"
                  : "e.g. Home Loan, Credit Card"
              }
              maxLength={100}
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Category
            </label>
            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as HoldingCategory)
              }
              className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            >
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Current value
            </label>
            <div className="flex items-center rounded-xl border border-zinc-200 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
              <span className="border-r border-zinc-200 px-4 py-3 text-sm text-zinc-500">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="10000"
                required
                className="w-full rounded-r-xl px-4 py-3 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Description{" "}
              <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add some details..."
              maxLength={500}
              rows={3}
              className="w-full resize-none rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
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
              className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
            >
              {isSaving ? "Saving..." : holding ? "Save changes" : "Add holding"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}