
import { useState } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  MessageSquare,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Bug,
  Lightbulb,
  MessageCircle,
  LoaderCircle,
  CalendarDays,
  UserRound,
  CheckCircle2,
  Filter,
} from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import type { AxiosError } from "axios";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

import type {
  FeedbackItem,
  FeedbackListResponse,
  FeedbackStatus,
  FeedbackStatusResponse,
  FeedbackType,
} from "../../types/feedback";

interface ApiError {
  message?: string;
}

const statusOptions: { value: FeedbackStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "reviewed", label: "Reviewed" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];

const statusStyles: Record<FeedbackStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  reviewed: "bg-blue-50 text-blue-700",
  resolved: "bg-emerald-50 text-emerald-700",
  dismissed: "bg-zinc-100 text-zinc-600",
};

const typeStyles: Record<FeedbackType, string> = {
  bug: "bg-red-50 text-red-700",
  feature: "bg-violet-50 text-violet-700",
  general: "bg-indigo-50 text-indigo-700",
};

const typeLabels: Record<FeedbackType, string> = {
  bug: "Bug Report",
  feature: "Feature Request",
  general: "General",
};

const typeIcons = {
  bug: Bug,
  feature: Lightbulb,
  general: MessageCircle,
};

export default function AdminFeedbackPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [pendingStatuses, setPendingStatuses] = useState<
    Record<string, FeedbackStatus>
  >({});
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const feedbackQueryKey = [
    "user",
    user?.id,
    "admin",
    "feedback",
    {
      status: statusFilter,
      type: typeFilter,
      page,
      limit: 10,
    },
  ] as const;

  const feedbackQuery = useQuery({
    queryKey: feedbackQueryKey,
    queryFn: async () => {
      const response = await api.get<FeedbackListResponse>(
        "/feedback/admin",
        {
          params: {
            status: statusFilter || undefined,
            type: typeFilter || undefined,
            page,
            limit: 10,
          },
        }
      );

      return response.data;
    },
    enabled: Boolean(user?.id),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });

  const feedback = feedbackQuery.data?.data ?? [];
  const totalFeedback = feedbackQuery.data?.pagination.total ?? 0;
  const totalPages = Math.max(
    1,
    feedbackQuery.data?.pagination.totalPages ?? 1
  );

  const handleStatusUpdate = async (item: FeedbackItem) => {
    const nextStatus = pendingStatuses[item._id] ?? item.status;

    if (nextStatus === item.status) return;

    setUpdatingId(item._id);

    try {
      const response = await api.patch<FeedbackStatusResponse>(
        `/feedback/admin/${item._id}/status`,
        { status: nextStatus }
      );

      // Remove the locally selected status after a successful update.
      setPendingStatuses((current) => {
        const updated = { ...current };
        delete updated[item._id];
        return updated;
      });

      // Refresh feedback lists and the admin overview.
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["user", user?.id, "admin", "feedback"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["user", user?.id, "admin", "overview"],
        }),
      ]);

      toast.success(response.data.message);
    } catch (error) {
      const axiosError = error as AxiosError<ApiError>;

      toast.error(
        axiosError.response?.data?.message ||
          "Failed to update feedback status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const selectClass =
    "rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
          eyebrow="Administration"
          title="Feedback Management"
          description="Review user submissions and manage their status."
        />

        <button
          onClick={() => void feedbackQuery.refetch()}
          disabled={feedbackQuery.isFetching}
          className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={feedbackQuery.isFetching ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={17} className="text-zinc-500" />
          <h2 className="text-sm font-semibold text-zinc-800">
            Filter submissions
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className={selectClass}
            aria-label="Filter by feedback status"
          >
            <option value="">All statuses</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setPage(1);
            }}
            className={selectClass}
            aria-label="Filter by feedback type"
          >
            <option value="">All types</option>
            <option value="bug">Bug Reports</option>
            <option value="feature">Feature Requests</option>
            <option value="general">General</option>
          </select>
        </div>
      </section>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-zinc-900">
            Submissions
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            {totalFeedback} matching submissions
          </p>
        </div>

        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600">
          Page {page} of {totalPages}
        </span>
      </div>

      {feedbackQuery.isLoading ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-zinc-200 bg-white">
          <LoaderCircle className="h-7 w-7 animate-spin text-indigo-600" />
        </div>
      ) : feedbackQuery.isError ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-16 text-center">
          <p className="font-semibold text-red-600">
            Unable to load feedback
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Something went wrong while fetching submissions.
          </p>
          <button
            onClick={() => void feedbackQuery.refetch()}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Try again
          </button>
        </div>
      ) : feedback.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-16 text-center">
          <MessageSquare
            size={34}
            className="mx-auto mb-3 text-zinc-300"
          />
          <p className="font-semibold text-zinc-700">
            No feedback found
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            There are no submissions matching these filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {feedback.map((item) => {
            const TypeIcon = typeIcons[item.type];
            const selectedStatus =
              pendingStatuses[item._id] ?? item.status;
            const hasChanges = selectedStatus !== item.status;
            const isUpdating = updatingId === item._id;

            return (
              <article
                key={item._id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span
                        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${typeStyles[item.type]}`}
                      >
                        <TypeIcon size={13} />
                        {typeLabels[item.type]}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[item.status]}`}
                      >
                        {item.status.charAt(0).toUpperCase() +
                          item.status.slice(1)}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-zinc-900">
                      {item.subject}
                    </h3>

                    <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-zinc-600">
                      {item.message}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-zinc-100 pt-4">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <UserRound size={14} />
                        <span>
                          {typeof item.user === "object" && item.user
                            ? item.user.name
                            : "Unknown user"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span>
                          {typeof item.user === "object" && item.user
                            ? item.user.email
                            : "No email"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <CalendarDays size={14} />
                        <span>
                          {format(
                            new Date(item.createdAt),
                            "dd MMM yyyy, hh:mm a"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full shrink-0 rounded-xl bg-zinc-50 p-4 sm:w-56">
                    <label
                      htmlFor={`feedback-status-${item._id}`}
                      className="mb-2 block text-xs font-semibold text-zinc-600"
                    >
                      Update status
                    </label>

                    <select
                      id={`feedback-status-${item._id}`}
                      value={selectedStatus}
                      onChange={(event) =>
                        setPendingStatuses((current) => ({
                          ...current,
                          [item._id]: event.target.value as FeedbackStatus,
                        }))
                      }
                      className={`${selectClass} w-full`}
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => void handleStatusUpdate(item)}
                      disabled={!hasChanges || isUpdating}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
                    >
                      {isUpdating ? (
                        <LoaderCircle
                          size={15}
                          className="animate-spin"
                        />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      Save status
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!feedbackQuery.isLoading &&
        !feedbackQuery.isError &&
        totalFeedback > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-500">
              Showing {feedback.length} of {totalFeedback} submissions
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
                disabled={page <= 1}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <span className="px-2 text-sm text-zinc-600">
                Page {page} of {totalPages}
              </span>

              <button
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  )
                }
                disabled={page >= totalPages}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
    </div>
  );
}
