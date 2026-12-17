import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, Clock3, Flame, X } from "lucide-react";
import axios from "axios";

import api from "../../lib/api";
import type {
  Habit,
  HabitHistoryResponse,
} from "../../types/habits";

interface HabitHistoryModalProps {
  habit: Habit;
  onClose: () => void;
}

export default function HabitHistoryModal({
  habit,
  onClose,
}: HabitHistoryModalProps) {
const historyQuery = useQuery({
  queryKey: [
    "user",
    habit.user,
    "habits",
    "history",
    habit._id,
  ],
  queryFn: async () => {
    console.log("HISTORY QUERY FUNCTION EXECUTED");

    const response = await api.get<HabitHistoryResponse>(
  `/habits/${habit._id}/history`
);

    return response.data.data;
  },
  staleTime: 0,
  gcTime: 0,
  refetchOnMount: "always",
});

  const history = historyQuery.data ?? null;
  console.log("Habit history query data:", historyQuery.data);
console.log("Habit history stats:", historyQuery.data?.stats);
  const isLoading = historyQuery.isPending;
  const error = historyQuery.isError
    ? axios.isAxiosError<{ message?: string }>(historyQuery.error)
      ? historyQuery.error.response?.data?.message ??
        "Unable to load habit history."
      : "Unable to load habit history."
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              Completion history
            </h2>
            <p className="mt-1 text-sm text-zinc-500">{habit.name}</p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100"
            aria-label="Close history"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {isLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />
                <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />
              </div>
              <div className="h-16 animate-pulse rounded-xl bg-zinc-100" />
              <div className="h-16 animate-pulse rounded-xl bg-zinc-100" />
            </div>
          ) : error ? (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          ) : history ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-orange-50 p-4">
                  <div className="flex items-center gap-2 text-orange-600">
                    <Flame size={18} />
                    <span className="text-sm font-medium">Current streak</span>
                  </div>
                  <p className="mt-3 text-3xl font-semibold text-zinc-900">
                    {history.stats.currentStreak}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Consecutive {habit.frequency} periods
                  </p>
                </div>

                <div className="rounded-xl bg-indigo-50 p-4">
                  <div className="flex items-center gap-2 text-indigo-600">
                    <CheckCircle2 size={18} />
                    <span className="text-sm font-medium">
                      Total completions
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-semibold text-zinc-900">
                    {history.stats.totalCompletions}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    All recorded completions
                  </p>
                </div>
              </div>

              <div className="mb-3 mt-7 flex items-center justify-between">
                <h3 className="font-semibold text-zinc-900">
                  Activity
                </h3>
                <span className="text-xs text-zinc-400">
                  {history.logs.length} records
                </span>
              </div>

              {history.logs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 py-10 text-center">
                  <Clock3 className="mx-auto text-zinc-300" size={28} />
                  <p className="mt-3 text-sm font-medium text-zinc-700">
                    No completions yet
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Your completed habits will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.logs.map((log) => (
                    <div
                      key={log._id}
                      className="flex items-start gap-3 rounded-xl border border-zinc-100 p-4"
                    >
                      <div className="mt-0.5 rounded-full bg-emerald-50 p-2 text-emerald-600">
                        <CheckCircle2 size={17} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-zinc-800">
                          Habit completed
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {format(
                            new Date(log.completedAt),
                            "dd MMM yyyy, hh:mm a"
                          )}
                        </p>

                        {log.note && (
                          <p className="mt-2 wrap-break-words text-sm text-zinc-600">
                            {log.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}