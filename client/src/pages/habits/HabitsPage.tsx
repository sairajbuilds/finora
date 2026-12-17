import { useEffect, useRef, useState } from "react";
import {
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  ArchiveRestore,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  History,
  Pencil,
  Plus,
  RefreshCw,
  Target,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import HabitFormModal from "../../components/habits/HabitFormModal";
import HabitHistoryModal from "../../components/habits/HabitHistoryModal";
import { useConfirmDialog } from "../../components/common/ConfirmDialog";
import { useAuth } from "../../context/AuthContext";

import type {
  Habit,
  HabitFrequency,
  HabitListResponse,
  HabitPayload,
  HabitSummary,
  HabitSummaryResponse,
} from "../../types/habits";

import {
  getFrequencyLabel,
  getHabitPeriodKey,
} from "../../utils/habits";

type HabitStatus = "active" | "archived";

const PAGE_SIZE = 9;

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? fallback;
  }

  return fallback;
}

function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
            {value}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-xs text-zinc-400">{subtitle}</p>
    </div>
  );
}

function HabitSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="h-5 w-2/3 rounded bg-zinc-100" />
      <div className="mt-3 h-4 w-full rounded bg-zinc-100" />
      <div className="mt-2 h-4 w-1/2 rounded bg-zinc-100" />
      <div className="mt-8 h-10 rounded-xl bg-zinc-100" />
    </div>
  );
}

export default function HabitsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { requestConfirmation, confirmDialog } = useConfirmDialog();
  const userId = user?.id;

  const [status, setStatus] = useState<HabitStatus>("active");
  const [frequency, setFrequency] = useState<HabitFrequency | "all">("all");
  const [page, setPage] = useState(1);

  const [isSaving, setIsSaving] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [historyHabit, setHistoryHabit] = useState<Habit | null>(null);

  const habitsQuery = useQuery({
    queryKey: [
      "user",
      userId,
      "habits",
      "list",
      { status, frequency, page, limit: PAGE_SIZE },
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        isActive: status === "active" ? "true" : "false",
        page: String(page),
        limit: String(PAGE_SIZE),
      });

      if (frequency !== "all") {
        params.set("frequency", frequency);
      }

      const response = await api.get<HabitListResponse>(
        `/habits?${params.toString()}`
      );

      return response.data;
    },
    enabled: Boolean(userId),
    placeholderData: (previousData) => previousData,
  });

  const summaryQuery = useQuery({
    queryKey: ["user", userId, "habits", "summary"],
    queryFn: async () => {
      const response = await api.get<HabitSummaryResponse>(
        "/habits/summary"
      );

      return response.data;
    },
    enabled: Boolean(userId),
  });

  const habits = habitsQuery.data?.data.habits ?? [];
  const summary: HabitSummary | null = summaryQuery.data?.data ?? null;
  const totalHabits = habitsQuery.data?.data.pagination.total ?? 0;
  const totalPages = Math.max(
    1,
    habitsQuery.data?.data.pagination.pages ?? 1
  );

  const isLoading = habitsQuery.isPending;
  const isRefreshing = habitsQuery.isFetching || summaryQuery.isFetching;

  const error =
    habitsQuery.isError && !habitsQuery.data
      ? getErrorMessage(habitsQuery.error, "Unable to load your habits.")
      : "";

  // Cache the history request for each visible habit.
  // These results also tell us whether the habit is completed this period.
  const historyQueries = useQueries({
    queries: habits.map((habit) => ({
      queryKey: [
        "user",
        userId,
        "habits",
        "history",
        habit._id,
      ],
      queryFn: async () => {
        const response = await api.get<{
          success: boolean;
          data: { logs: { periodKey: string }[] };
        }>(`/habits/${habit._id}/history`);

        return response.data.data;
      },
      enabled: Boolean(userId),
    })),
  });
  
  // Determine which habits have been completed in their current period.
  const completedThisPeriod: Record<string, boolean> = {};

  habits.forEach((habit, index) => {
    const history = historyQueries[index]?.data;
    const currentKey = getHabitPeriodKey(new Date(), habit.frequency);

    completedThisPeriod[habit._id] =
      history?.logs.some((log) => log.periodKey === currentKey) ?? false;
  });

  // Keep the latest data available to scheduled callbacks.
  const reminderDataRef = useRef({
    habits,
    completedThisPeriod,
  });

  reminderDataRef.current = {
    habits,
    completedThisPeriod,
  };

  // Changes when a habit's completion status changes.
  const completionSignature = habits
    .map((habit) => `${habit._id}:${completedThisPeriod[habit._id]}`)
    .join("|");

  useEffect(() => {
    const timeoutIds: number[] = [];

    const getTodayKey = () => {
      const now = new Date();

      return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");
    };

    const fireReminder = (habitId: string, reminderTime: string) => {
      const {
        habits: latestHabits,
        completedThisPeriod: completed,
      } = reminderDataRef.current;

      const habit = latestHabits.find((item) => item._id === habitId);

      if (
        !habit ||
        !habit.isActive ||
        habit.reminderTime !== reminderTime ||
        completed[habitId]
      ) {
        return;
      }

      const storageKey = `finora_reminder_${habitId}_${getTodayKey()}`;

      if (localStorage.getItem(storageKey)) {
        return;
      }

      console.info("[Finora Reminders] TRIGGERED", {
        habit: habit.name,
        reminderTime,
        triggeredAt: new Date().toLocaleTimeString(),
      });

      toast(`Time for your habit: ${habit.name}`, {
        icon: "⏰",
        duration: 6000,
      });

      localStorage.setItem(storageKey, "shown");
    };

    const scheduleReminders = () => {
      const now = new Date();

      const {
        habits: currentHabits,
        completedThisPeriod: completed,
      } = reminderDataRef.current;

      currentHabits.forEach((habit) => {
        if (!habit.isActive || !habit.reminderTime) return;

        if (completed[habit._id]) {
          console.debug("[Finora Reminders] Skipped: completed", habit.name);
          return;
        }

        const [hours, minutes] = habit.reminderTime.split(":").map(Number);

        if (
          !Number.isInteger(hours) ||
          !Number.isInteger(minutes) ||
          hours < 0 ||
          hours > 23 ||
          minutes < 0 ||
          minutes > 59
        ) {
          console.warn("[Finora Reminders] Invalid reminder time", habit);
          return;
        }

        const storageKey = `finora_reminder_${habit._id}_${getTodayKey()}`;

        if (localStorage.getItem(storageKey)) {
          console.debug("[Finora Reminders] Already shown today", habit.name);
          return;
        }

        const targetTime = new Date(now);
        targetTime.setHours(hours, minutes, 0, 0);

        const delay = Math.max(0, targetTime.getTime() - now.getTime());

        console.debug("[Finora Reminders] Scheduled", {
          habit: habit.name,
          reminderTime: habit.reminderTime,
          firesInSeconds: Math.round(delay / 1000),
        });

        const timeoutId = window.setTimeout(() => {
          fireReminder(habit._id, habit.reminderTime!);
        }, delay);

        timeoutIds.push(timeoutId);
      });
    };

    // If the browser delays a timeout in the background,
    // check for overdue reminders when the user returns.
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;

      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      const { habits: currentHabits } = reminderDataRef.current;

      currentHabits.forEach((habit) => {
        if (!habit.isActive || !habit.reminderTime) return;

        const [hours, minutes] = habit.reminderTime.split(":").map(Number);
        const reminderMinutes = hours * 60 + minutes;

        if (currentMinutes >= reminderMinutes) {
          fireReminder(habit._id, habit.reminderTime);
        }
      });
    };

    scheduleReminders();

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [habits, completionSignature]);

  async function invalidateHabitData(habitId?: string) {
    const invalidations = [
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "habits"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "dashboard"],
      }),
    ];

    if (habitId) {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "habits", "history", habitId],
        })
      );
    }

    await Promise.all(invalidations);
  }

  async function handleRefresh() {
    await invalidateHabitData();
  }

  function openCreateModal() {
    setEditingHabit(null);
    setIsFormOpen(true);
  }

  function openEditModal(habit: Habit) {
    setEditingHabit(habit);
    setIsFormOpen(true);
  }

  async function handleSave(payload: HabitPayload) {
    try {
      setIsSaving(true);

      if (editingHabit) {
        await api.patch(`/habits/${editingHabit._id}`, payload);
        toast.success("Habit updated successfully.");
      } else {
        await api.post("/habits", payload);
        toast.success("Habit created successfully.");
      }

      setIsFormOpen(false);
      setEditingHabit(null);

      if (page !== 1) {
        setPage(1);
      }

      await invalidateHabitData();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Unable to save habit."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleComplete(habit: Habit) {
    try {
      setCompletingId(habit._id);

      await api.post(`/habits/${habit._id}/complete`, {});

      toast.success("Habit marked as completed!");

      await invalidateHabitData(habit._id);
    } catch (err: unknown) {
      toast.error(
        getErrorMessage(err, "Unable to complete this habit.")
      );
    } finally {
      setCompletingId(null);
    }
  }

  async function handleUndoCompletion(habit: Habit) {
    try {
      setCompletingId(habit._id);
      await api.delete(`/habits/${habit._id}/complete`);
      toast.success("Current-period completion undone.");
      await invalidateHabitData(habit._id);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Unable to undo this completion."));
    } finally {
      setCompletingId(null);
    }
  }

  async function handleArchive(habit: Habit) {
    requestConfirmation({
      title: "Archive habit?",
      message: `Archive "${habit.name}"? Its completion history will be preserved.`,
      confirmLabel: "Archive habit",
      onConfirm: async () => {
        try {
          await api.delete(`/habits/${habit._id}`);
          toast.success("Habit archived successfully.");
          if (habits.length === 1 && page > 1) setPage((previous) => previous - 1);
          await invalidateHabitData(habit._id);
        } catch (err: unknown) {
          toast.error(getErrorMessage(err, "Unable to archive habit."));
        }
      },
    });
  }

  async function handleRestore(habit: Habit) {
    try {
      await api.patch(`/habits/${habit._id}`, {
        isActive: true,
      });

      toast.success("Habit restored successfully.");

      if (habits.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      }

      await invalidateHabitData(habit._id);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Unable to restore habit."));
    }
  }

  const statsByHabitId = new Map(
    (summary?.habits ?? []).map((habitStat) => [
      String(habitStat.habitId),
      habitStat,
    ])
  );

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
            eyebrow="Build consistency"
            title="Financial Habits"
            description="Build better financial routines, one completion at a time."
          />

        <div className="flex items-center gap-2">
          <button
            onClick={() => void handleRefresh()}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            <Plus size={17} />
            New habit
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Active habits"
          value={summary?.totalActiveHabits ?? "—"}
          subtitle="Habits currently in progress"
          icon={Target}
          iconClass="bg-indigo-50 text-indigo-600"
        />

        <SummaryCard
          title="Completions this month"
          value={summary?.completedThisMonth ?? "—"}
          subtitle="Recorded this calendar month"
          icon={CheckCircle2}
          iconClass="bg-emerald-50 text-emerald-600"
        />

        <SummaryCard
          title="Total completions"
          value={summary?.totalCompletions ?? "—"}
          subtitle="Across all your habits"
          icon={CalendarDays}
          iconClass="bg-blue-50 text-blue-600"
        />

        <SummaryCard
          title="Habits tracked"
          value={summary?.habits.length ?? "—"}
          subtitle="Active habits with statistics"
          icon={Flame}
          iconClass="bg-orange-50 text-orange-600"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setStatus("active");
              setPage(1);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              status === "active"
                ? "bg-indigo-50 text-indigo-700"
                : "text-zinc-500 hover:bg-zinc-50"
            }`}
          >
            Active
          </button>

          <button
            onClick={() => {
              setStatus("archived");
              setPage(1);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              status === "archived"
                ? "bg-indigo-50 text-indigo-700"
                : "text-zinc-500 hover:bg-zinc-50"
            }`}
          >
            Archived
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-500">Frequency</span>

          <select
            value={frequency}
            onChange={(event) => {
              setFrequency(
                event.target.value as HabitFrequency | "all"
              );
              setPage(1);
            }}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-indigo-500"
          >
            <option value="all">All frequencies</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      </div>

      {/* Habit list */}
      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
          <p className="text-sm text-red-700">{error}</p>
          <button
            onClick={() => void habitsQuery.refetch()}
            className="mt-3 text-sm font-medium text-red-700 underline"
          >
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <HabitSkeleton key={index} />
          ))}
        </div>
      ) : habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Target size={25} />
          </div>

          <h3 className="mt-4 font-semibold text-zinc-900">
            {status === "active"
              ? "No habits yet"
              : "No archived habits"}
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-500">
            {status === "active"
              ? "Start building better financial routines by creating your first habit."
              : "Habits you archive will appear here. You can restore them at any time."}
          </p>

          {status === "active" && (
            <button
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              <Plus size={16} />
              Create your first habit
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {habits.map((habit) => {
              const stats = statsByHabitId.get(habit._id);
              const isCompleted =
                completedThisPeriod[habit._id] ?? false;
              const isCompleting = completingId === habit._id;

              return (
                <article
                  key={habit._id}
                  className="flex h-full min-w-0 flex-col rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">
                          {getFrequencyLabel(habit.frequency)}
                        </span>
                        {habit.reminderTime && (
                          <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                             ⏰ {habit.reminderTime}
                          </span>
                        )}

                        {status === "archived" && (
                          <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-500">
                            Archived
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 min-h-7 text-base font-semibold leading-7 text-zinc-900 wrap-anywhere">
                        {habit.name}
                      </h3>
                    </div>

                    {status === "active" ? (
                      <button
                        onClick={() => openEditModal(habit)}
                        aria-label={`Edit ${habit.name}`}
                        className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
                      >
                        <Pencil size={17} />
                      </button>
                    ) : null}
                  </div>

                  <p className="mt-1 min-h-10 max-h-10 min-w-0 overflow-hidden text-sm leading-5 text-zinc-500 line-clamp-2 wrap-anywhere">
                    {habit.description || "No description added."}
                  </p>

                  <div className="mt-2 flex h-5 items-center gap-2 text-sm text-zinc-600">
                    {habit.targetAmount !== undefined ? (
                  <>
                  <Target size={15} className="shrink-0 text-zinc-400" />
                   <span>
                  Target: {habit.targetAmount.toLocaleString("en-IN")}
                  </span>
                </>
                ) : null}
                </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-zinc-50 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Flame size={14} className="text-orange-500" />
                        Current streak
                      </div>
                      <p className="mt-2 text-xl font-semibold text-zinc-900">
                        {stats?.currentStreak ?? 0}
                      </p>
                    </div>

                    <div className="rounded-xl bg-zinc-50 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <CheckCircle2
                          size={14}
                          className="text-emerald-600"
                        />
                        Completions
                      </div>
                      <p className="mt-2 text-xl font-semibold text-zinc-900">
                        {stats?.totalCompletions ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4">
                    {status === "active" ? (
                      <>
                        {isCompleted ? (
                          <button
                            onClick={() => void handleUndoCompletion(habit)}
                            disabled={isCompleting}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
                          >
                            <Check size={16} />
                            {isCompleting ? "Updating..." : "Undo completion"}
                          </button>
                        ) : (
                          <button
                            onClick={() => void handleComplete(habit)}
                            disabled={isCompleting}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isCompleting ? "Saving..." : <><Check size={16} />Mark complete</>}
                          </button>
                        )}

                        <button
                          onClick={() => void handleArchive(habit)}
                          aria-label={`Archive ${habit.name}`}
                          title="Archive habit"
                          className="rounded-xl border border-zinc-200 p-2.5 text-zinc-500 transition hover:bg-zinc-50 hover:text-red-600"
                        >
                          <Trash2 size={17} />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => void handleRestore(habit)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
                      >
                        <ArchiveRestore size={16} />
                        Restore habit
                      </button>
                    )}

                    <button
                      onClick={() => setHistoryHabit(habit)}
                      title="View history"
                      aria-label={`View history for ${habit.name}`}
                      className="rounded-xl border border-zinc-200 p-2.5 text-zinc-500 transition hover:bg-zinc-50 hover:text-indigo-600"
                    >
                      <History size={17} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-4 sm:flex-row">
            <p className="text-sm text-zinc-500">
              Showing {habits.length} of {totalHabits} habits
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setPage((previous) => previous - 1)}
                disabled={page <= 1}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="text-sm text-zinc-600">
                Page {page} of {totalPages}
              </span>

              <button
                onClick={() => setPage((previous) => previous + 1)}
                disabled={page >= totalPages}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Create / edit modal */}
      {isFormOpen && (
        <HabitFormModal
          habit={editingHabit}
          isSaving={isSaving}
          onClose={() => {
            if (!isSaving) {
              setIsFormOpen(false);
              setEditingHabit(null);
            }
          }}
          onSubmit={handleSave}
        />
      )}

      {confirmDialog}

      {/* History modal */}
      {historyHabit && (
        <HabitHistoryModal
          habit={historyHabit}
          onClose={() => setHistoryHabit(null)}
        />
      )}
    </div>
  );
}