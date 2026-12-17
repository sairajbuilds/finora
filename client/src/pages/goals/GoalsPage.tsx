import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Flag,
  History,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Target,
  Trophy,
  Wallet,
  XCircle,
  Trash2,
} from "lucide-react";
import { differenceInCalendarDays, format, isPast, isToday } from "date-fns";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import GoalFormModal from "../../components/goals/GoalFormModal";
import ContributionModal from "../../components/goals/ContributionModal";
import ContributionHistoryModal from "../../components/goals/ContributionHistoryModal";
import { useConfirmDialog } from "../../components/common/ConfirmDialog";
import { useAuth } from "../../context/AuthContext";
import type {
  ContributionPayload,
  GoalPayload,
  GoalStatus,
  GoalsListResponse,
  SavingsGoal,
} from "../../types/goals";

type GoalTab = "all" | GoalStatus;

const PAGE_SIZE = 9;

const currency = (amount: number) =>
  amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDeadline = (deadline?: string) => {
  if (!deadline) return "No deadline";

  const date = new Date(deadline);

  if (isToday(date)) return "Due today";
  if (isPast(date)) return `Overdue · ${format(date, "dd MMM yyyy")}`;

  const days = differenceInCalendarDays(date, new Date());

  if (days <= 7) return `${days} days left`;

  return `Due ${format(date, "dd MMM yyyy")}`;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = error.response;

    if (
      typeof response === "object" &&
      response !== null &&
      "data" in response
    ) {
      const data = response.data;

      if (
        typeof data === "object" &&
        data !== null &&
        "message" in data &&
        typeof data.message === "string"
      ) {
        return data.message;
      }
    }
  }

  return fallback;
};

export default function GoalsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { requestConfirmation, confirmDialog } = useConfirmDialog();
  const userId = user?.id;

  const [activeTab, setActiveTab] = useState<GoalTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [isSaving, setIsSaving] = useState(false);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [contributingGoal, setContributingGoal] =
    useState<SavingsGoal | null>(null);
  const [historyGoal, setHistoryGoal] = useState<SavingsGoal | null>(null);

  const goalsQuery = useQuery({
    queryKey: ["user", userId, "goals", "list"],
    queryFn: async () => {
      const response = await api.get<GoalsListResponse>("/goals", {
        params: { page: 1, limit: 100 },
      });

      const allGoals = response.data.data.goals;

      allGoals.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );

      return allGoals;
    },
    enabled: Boolean(userId),
  });

  const goals = goalsQuery.data ?? [];
  const isLoading = goalsQuery.isPending;
  const isRefreshing = goalsQuery.isFetching;

  const error =
    goalsQuery.isError && !goalsQuery.data
      ? getErrorMessage(
          goalsQuery.error,
          "Unable to load your savings goals."
        )
      : "";

  async function invalidateGoalData(goalId?: string) {
    const invalidations = [
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "goals"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "dashboard"],
      }),
    ];

    if (goalId) {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: [
            "user",
            userId,
            "goals",
            "contributions",
            goalId,
          ],
        })
      );
    }

    await Promise.all(invalidations);
  }

  async function handleRefresh() {
    await invalidateGoalData();
  }

  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      const matchesTab =
        activeTab === "all" || goal.status === activeTab;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        goal.name.toLowerCase().includes(query) ||
        goal.description?.toLowerCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [goals, activeTab, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredGoals.length / PAGE_SIZE)
  );

  const paginatedGoals = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredGoals.slice(start, start + PAGE_SIZE);
  }, [filteredGoals, page]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const stats = useMemo(() => {
    const active = goals.filter((goal) => goal.status === "active");
    const completed = goals.filter((goal) => goal.status === "completed");

    return {
      activeCount: active.length,
      completedCount: completed.length,
      totalSaved: goals.reduce(
        (total, goal) => total + goal.currentAmount,
        0
      ),
      activeTarget: active.reduce(
        (total, goal) => total + goal.targetAmount,
        0
      ),
    };
  }, [goals]);

  const handleCreate = async (payload: GoalPayload) => {
    setIsSaving(true);

    try {
      await api.post("/goals", payload);

      toast.success("Savings goal created");
      setIsGoalModalOpen(false);

      await invalidateGoalData();
    } catch (requestError) {
      toast.error(
        getErrorMessage(
          requestError,
          "Could not create savings goal."
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdate = async (payload: GoalPayload) => {
    if (!editingGoal) return;

    setIsSaving(true);

    try {
      await api.patch(`/goals/${editingGoal._id}`, payload);

      toast.success("Savings goal updated");
      setEditingGoal(null);
      setIsGoalModalOpen(false);

      await invalidateGoalData(editingGoal._id);
    } catch (requestError) {
      toast.error(
        getErrorMessage(
          requestError,
          "Could not update savings goal."
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveGoal = async (payload: GoalPayload) => {
    if (editingGoal) {
      await handleUpdate(payload);
    } else {
      await handleCreate(payload);
    }
  };

  const handleAddContribution = async (
    payload: ContributionPayload
  ) => {
    if (!contributingGoal) return;

    const goalId = contributingGoal._id;

    setIsSaving(true);

    try {
      const response = await api.post(
        `/goals/${goalId}/contributions`,
        payload
      );

      const updatedGoal = response.data.data.goal as SavingsGoal;

      toast.success(
        updatedGoal.status === "completed"
          ? "Congratulations! You've completed this goal."
          : "Contribution added successfully"
      );

      setContributingGoal(null);

      await invalidateGoalData(goalId);
    } catch (requestError) {
      toast.error(
        getErrorMessage(
          requestError,
          "Could not add contribution."
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelGoal = (goal: SavingsGoal) => {
    requestConfirmation({
      title: "Cancel savings goal?",
      message: `Cancel "${goal.name}"? You won't be able to add further contributions.`,
      confirmLabel: "Cancel goal",
      onConfirm: async () => {
        try {
          await api.patch(`/goals/${goal._id}`, { status: "cancelled" });
          toast.success("Goal cancelled");
          await invalidateGoalData(goal._id);
        } catch (requestError) {
          toast.error(getErrorMessage(requestError, "Could not cancel goal."));
        }
      },
    });
  };

  const handleDeleteGoal = (goal: SavingsGoal) => {
    requestConfirmation({
      title: "Delete savings goal?",
      message: `Delete "${goal.name}" and its entire contribution history? This cannot be undone.`,
      confirmLabel: "Delete goal",
      onConfirm: async () => {
        try {
          await api.delete(`/goals/${goal._id}`);
          toast.success("Goal and contribution history deleted");
          queryClient.removeQueries({ queryKey: ["user", userId, "goals", "contributions", goal._id] });
          await invalidateGoalData();
        } catch (requestError) {
          toast.error(getErrorMessage(requestError, "Could not delete goal."));
        }
      },
    });
  };

  const openCreateModal = () => {
    setEditingGoal(null);
    setIsGoalModalOpen(true);
  };

  const openEditModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setIsGoalModalOpen(true);
  };

  const tabs: { id: GoalTab; label: string; count: number }[] = [
    { id: "all", label: "All goals", count: goals.length },
    {
      id: "active",
      label: "Active",
      count: goals.filter((goal) => goal.status === "active").length,
    },
    {
      id: "completed",
      label: "Completed",
      count: goals.filter((goal) => goal.status === "completed").length,
    },
    {
      id: "cancelled",
      label: "Cancelled",
      count: goals.filter((goal) => goal.status === "cancelled").length,
    },
  ];

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
            eyebrow="Build towards something"
            title="Savings Goals"
            description="Turn your financial plans into achievable milestones."
          />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-800"
          >
            <Plus size={17} />
            New goal
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Wallet size={19} />}
          label="Total saved"
          value={`₹${currency(stats.totalSaved)}`}
          detail="Across all your goals"
          iconClass="bg-violet-50 text-violet-600"
        />
        <StatCard
          icon={<Target size={19} />}
          label="Active goals"
          value={String(stats.activeCount)}
          detail="Goals you're working towards"
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          icon={<Trophy size={19} />}
          label="Goals completed"
          value={String(stats.completedCount)}
          detail="Targets you've achieved"
          iconClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={<Flag size={19} />}
          label="Active targets"
          value={`₹${currency(stats.activeTarget)}`}
          detail="Combined target amount"
          iconClass="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Goal list */}
      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-zinc-900">Your goals</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Keep track of every milestone.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search goals..."
              className="w-full rounded-xl border border-zinc-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-zinc-100 px-5 pt-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
              }}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "border-violet-600 text-violet-700"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === tab.id
                    ? "bg-violet-50 text-violet-700"
                    : "bg-zinc-100 text-zinc-500"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="p-5">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-2xl bg-zinc-100"
                />
              ))}
            </div>
          ) : error ? (
            <div className="py-14 text-center">
              <p className="font-medium text-zinc-800">Couldn't load your goals</p>
              <p className="mt-1 text-sm text-zinc-500">{error}</p>
              <button
                type="button"
                onClick={() => void handleRefresh()}
                className="mt-4 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
              >
                Try again
              </button>
            </div>
          ) : filteredGoals.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <Target size={25} />
              </div>
              <h3 className="font-semibold text-zinc-900">
                {searchQuery
                  ? "No matching goals"
                  : activeTab === "all"
                    ? "Your first goal starts here"
                    : `No ${activeTab} goals`}
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500">
                {searchQuery
                  ? "Try a different search term."
                  : activeTab === "all"
                    ? "Create a savings goal and start making progress towards it."
                    : "There is nothing to show in this category yet."}
              </p>
              {activeTab === "all" && !searchQuery && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
                >
                  <Plus size={16} />
                  Create your first goal
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {paginatedGoals.map((goal) => (
                  <GoalCard
                    key={goal._id}
                    goal={goal}
                    onContribute={() => setContributingGoal(goal)}
                    onEdit={() => openEditModal(goal)}
                    onHistory={() => setHistoryGoal(goal)}
                    onCancel={() => void handleCancelGoal(goal)}
                    onDelete={() => void handleDeleteGoal(goal)}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-zinc-100 pt-5 sm:flex-row">
                  <p className="text-sm text-zinc-500">
                    Showing {(page - 1) * PAGE_SIZE + 1}–
                    {Math.min(page * PAGE_SIZE, filteredGoals.length)} of{" "}
                    {filteredGoals.length} goals
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((current) => current - 1)}
                      className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span className="px-2 text-sm text-zinc-600">
                      {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page === totalPages}
                      onClick={() => setPage((current) => current + 1)}
                      className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {confirmDialog}

      {/* Modals */}
      {isGoalModalOpen && (
        <GoalFormModal
          goal={editingGoal}
          onClose={() => {
            if (!isSaving) {
              setIsGoalModalOpen(false);
              setEditingGoal(null);
            }
          }}
          onSubmit={handleSaveGoal}
          isSaving={isSaving}
        />
      )}

      {contributingGoal && (
        <ContributionModal
          goal={contributingGoal}
          onClose={() => {
            if (!isSaving) setContributingGoal(null);
          }}
          onSubmit={handleAddContribution}
          isSaving={isSaving}
        />
      )}

      {historyGoal && (
        <ContributionHistoryModal
          goal={historyGoal}
          onClose={() => setHistoryGoal(null)}
        />
      )}
    </div>
  );
}

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  iconClass: string;
}

function StatCard({ icon, label, value, detail, iconClass }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-500">{label}</p>
        <div className={`rounded-xl p-2.5 ${iconClass}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-zinc-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-zinc-500">{detail}</p>
    </div>
  );
}

interface GoalCardProps {
  goal: SavingsGoal;
  onContribute: () => void;
  onEdit: () => void;
  onHistory: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

function GoalCard({
  goal,
  onContribute,
  onEdit,
  onHistory,
  onCancel,
  onDelete,
}: GoalCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = goal.status === "active";
  const isCompleted = goal.status === "completed";
  const progress = Math.min(Math.max(goal.progress, 0), 100);

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-zinc-200 p-5 transition hover:border-violet-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`rounded-xl p-2.5 ${
              isCompleted
                ? "bg-emerald-50 text-emerald-600"
                : goal.status === "cancelled"
                  ? "bg-zinc-100 text-zinc-500"
                  : "bg-violet-50 text-violet-600"
            }`}
          >
            {isCompleted ? <Trophy size={20} /> : <Target size={20} />}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-zinc-900">{goal.name}</h3>
            <p className="mt-1 line-clamp-2 min-h-5 text-xs text-zinc-500">
              {goal.description || "No description added"}
            </p>
          </div>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Goal actions"
          >
            <MoreHorizontal size={20} />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-10 cursor-default"
                aria-label="Close actions menu"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-9 z-20 w-44 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                {isActive && (
                  <MenuButton
                    icon={<Edit2 size={15} />}
                    label="Edit goal"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit();
                    }}
                  />
                )}
                <MenuButton
                  icon={<History size={15} />}
                  label="Contribution history"
                  onClick={() => {
                    setMenuOpen(false);
                    onHistory();
                  }}
                />
                {isActive && (
                  <MenuButton
                    icon={<XCircle size={15} />}
                    label="Cancel goal"
                    onClick={() => {
                      setMenuOpen(false);
                      onCancel();
                    }}
                  />
                )}
                <MenuButton
                  icon={<Trash2 size={15} />}
                  label="Delete goal"
                  danger
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete();
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs text-zinc-500">Current savings</p>
            <p className="mt-1 text-xl font-bold text-zinc-900">
              ₹{currency(goal.currentAmount)}
            </p>
          </div>
          <p className="text-sm font-semibold text-violet-700">
            {progress.toFixed(1)}%
          </p>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isCompleted
                ? "bg-emerald-500"
                : goal.status === "cancelled"
                  ? "bg-zinc-400"
                  : "bg-violet-600"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-2 flex justify-between gap-2 text-xs text-zinc-500">
          <span>₹{currency(goal.currentAmount)}</span>
          <span>Target ₹{currency(goal.targetAmount)}</span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
        <div>
          <p className="text-xs text-zinc-500">
            {isCompleted ? "Completed" : "Remaining"}
          </p>
          <p className="mt-1 text-sm font-semibold text-zinc-800">
            {isCompleted
              ? "Target reached"
              : `₹${currency(goal.remainingAmount)}`}
          </p>
        </div>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1 text-xs text-zinc-500">
            <CalendarDays size={12} />
            Target date
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              goal.deadline && isPast(new Date(goal.deadline)) && isActive
                ? "text-red-600"
                : "text-zinc-700"
            }`}
          >
            {formatDeadline(goal.deadline)}
          </p>
        </div>
      </div>

      <div className="mt-4">
        {isActive ? (
          <button
            type="button"
            onClick={onContribute}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700"
          >
            <ArrowDownToLine size={16} />
            Add contribution
          </button>
        ) : (
          <div
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium ${
              isCompleted
                ? "bg-emerald-50 text-emerald-700"
                : "bg-zinc-100 text-zinc-600"
            }`}
          >
            {isCompleted ? <Check size={16} /> : <XCircle size={16} />}
            {isCompleted ? "Goal completed" : "Goal cancelled"}
          </div>
        )}
      </div>
    </article>
  );
}

interface MenuButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

function MenuButton({
  icon,
  label,
  onClick,
  danger = false,
}: MenuButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
        danger
          ? "text-red-600 hover:bg-red-50"
          : "text-zinc-700 hover:bg-zinc-100"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}