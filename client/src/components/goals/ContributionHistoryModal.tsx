import { useState } from "react";
import {
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";

import { ArrowDownLeft, CalendarDays, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { format } from "date-fns";
import api from "../../lib/api";
import type {
  ContributionsResponse,
  SavingsGoal,
} from "../../types/goals";

interface ContributionHistoryModalProps {
  goal: SavingsGoal;
  onClose: () => void;
}

const currency = (amount: number) =>
  amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function ContributionHistoryModal({
  goal,
  onClose,
}: ContributionHistoryModalProps) {
  const [page, setPage] = useState(1);

  const historyQuery = useQuery({
    queryKey: [
      "user",
      goal.user,
      "goals",
      "contributions",
      goal._id,
      page,
    ],
    queryFn: async () => {
      const response = await api.get<ContributionsResponse>(
        `/goals/${goal._id}/contributions`,
        { params: { page, limit: 8 } }
      );

      return response.data.data;
    },
    placeholderData: keepPreviousData,
  });

  const contributions = historyQuery.data?.contributions ?? [];
  const pages = historyQuery.data?.pagination.pages ?? 1;
  const total = historyQuery.data?.pagination.total ?? 0;
  const isLoading = historyQuery.isPending;
  const error = historyQuery.isError
    ? "Unable to load contribution history."
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              Contribution history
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

        <div className="grid grid-cols-2 gap-3 border-b border-zinc-100 p-5">
          <div className="rounded-xl bg-violet-50 p-4">
            <p className="text-xs font-medium text-violet-600">Total saved</p>
            <p className="mt-1 text-xl font-semibold text-zinc-900">
              ₹{currency(goal.currentAmount)}
            </p>
          </div>
          <div className="rounded-xl bg-zinc-50 p-4">
            <p className="text-xs font-medium text-zinc-500">Contributions</p>
            <p className="mt-1 text-xl font-semibold text-zinc-900">{total}</p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-xl bg-zinc-100"
                />
              ))}
            </div>
          ) : error ? (
            <div className="py-10 text-center text-sm text-red-600">{error}</div>
          ) : contributions.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                <ArrowDownLeft size={22} />
              </div>
              <p className="font-medium text-zinc-800">No contributions yet</p>
              <p className="mt-1 text-sm text-zinc-500">
                Your contributions will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {contributions.map((contribution) => (
                <div
                  key={contribution._id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-zinc-100 p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-full bg-emerald-50 p-2 text-emerald-600">
                      <ArrowDownLeft size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {contribution.note || "Savings contribution"}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                        <CalendarDays size={13} />
                        {format(
                          new Date(contribution.contributedAt),
                          "dd MMM yyyy"
                        )}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
                        <Clock size={12} />
                        {format(
                          new Date(contribution.contributedAt),
                          "hh:mm a"
                        )}
                      </p>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-emerald-600">
                    +₹{currency(contribution.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {!isLoading && pages > 1 && (
          <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-4">
            <p className="text-xs text-zinc-500">
              Page {page} of {pages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}