
import { useState, type FormEvent } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Bug,
  CheckCircle2,
  Clock3,
  Lightbulb,
  MessageSquare,
  Send,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";
import type { AxiosError } from "axios";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

import type {
  FeedbackItem,
  FeedbackListResponse,
  FeedbackPayload,
  FeedbackType,
} from "../../types/feedback";

interface ApiError {
  message?: string;
}

const initialForm: FeedbackPayload = {
  type: "general",
  subject: "",
  message: "",
};

const statusStyles = {
  pending: "bg-amber-50 text-amber-700",
  reviewed: "bg-blue-50 text-blue-700",
  resolved: "bg-emerald-50 text-emerald-700",
  dismissed: "bg-zinc-100 text-zinc-600",
};

function StatusBadge({ status }: { status: FeedbackItem["status"] }) {
  const Icon =
    status === "resolved"
      ? CheckCircle2
      : status === "dismissed"
        ? XCircle
        : status === "reviewed"
          ? MessageSquare
          : Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[status]}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

const feedbackTypes: {
  value: FeedbackType;
  label: string;
  description: string;
  icon: typeof Bug;
}[] = [
  {
    value: "bug",
    label: "Bug report",
    description: "Something isn't working as expected.",
    icon: Bug,
  },
  {
    value: "feature",
    label: "Feature request",
    description: "Suggest something you'd like to see.",
    icon: Lightbulb,
  },
  {
    value: "general",
    label: "General feedback",
    description: "Share your thoughts about Finora.",
    icon: MessageSquare,
  },
];

export default function FeedbackPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<FeedbackPayload>(initialForm);

  // Fetch the current user's feedback history.
  const feedbackQueryKey = [
    "user",
    user?.id,
    "feedback",
    "list",
  ] as const;

  const feedbackQuery = useQuery({
    queryKey: feedbackQueryKey,
    queryFn: async () => {
      const response = await api.get<FeedbackListResponse>("/feedback");
      return response.data.data;
    },
    enabled: Boolean(user?.id),
    staleTime: 60 * 1000,
  });

  const feedback = feedbackQuery.data ?? [];

  // Submit feedback and refresh the history after success.
  const submitFeedbackMutation = useMutation({
    mutationFn: async (payload: FeedbackPayload) => {
      await api.post("/feedback", payload);
    },
    onSuccess: async () => {
      toast.success(
        "Feedback submitted. Thanks for helping us improve!"
      );

      setForm(initialForm);

      await queryClient.invalidateQueries({
        queryKey: feedbackQueryKey,
      });
    },
    onError: (error: unknown) => {
      const axiosError = error as AxiosError<ApiError>;

      toast.error(
        axiosError.response?.data?.message ||
          "Unable to submit feedback. Please try again."
      );
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (form.subject.trim().length < 3) {
      toast.error("Subject must contain at least 3 characters.");
      return;
    }

    if (form.message.trim().length < 10) {
      toast.error("Please provide a little more detail in your message.");
      return;
    }

    submitFeedbackMutation.mutate({
      ...form,
      subject: form.subject.trim(),
      message: form.message.trim(),
    });
  };

  const isSubmitting = submitFeedbackMutation.isPending;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Your voice matters"
        title="Feedback"
        description="Report an issue, suggest an improvement, or tell us what you think."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="mb-6">
            <h2 className="text-base font-semibold text-zinc-900">
              Send us feedback
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Give us enough detail to understand what you're sharing.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-700">
                Feedback type
              </label>

              <div className="grid gap-2">
                {feedbackTypes.map((item) => {
                  const Icon = item.icon;
                  const selected = form.type === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          type: item.value,
                        }))
                      }
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-emerald-500 bg-emerald-50"
                          : "border-zinc-200 hover:bg-zinc-50"
                      }`}
                    >
                      <div
                        className={`rounded-lg p-2 ${
                          selected
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-zinc-100 text-zinc-500"
                        }`}
                      >
                        <Icon size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-zinc-800">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {item.description}
                        </p>
                      </div>

                      {selected && (
                        <CheckCircle2
                          size={18}
                          className="text-emerald-600"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="feedback-subject"
                className="mb-2 block text-sm font-medium text-zinc-700"
              >
                Subject
              </label>
              <input
                id="feedback-subject"
                type="text"
                value={form.subject}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    subject: event.target.value,
                  }))
                }
                maxLength={120}
                required
                placeholder="Briefly describe your feedback"
                className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label
                htmlFor="feedback-message"
                className="mb-2 block text-sm font-medium text-zinc-700"
              >
                Message
              </label>
              <textarea
                id="feedback-message"
                value={form.message}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    message: event.target.value,
                  }))
                }
                rows={5}
                maxLength={2000}
                required
                placeholder="Tell us more..."
                className="w-full resize-y rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <p className="mt-1 text-right text-xs text-zinc-400">
                {form.message.length}/2000
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              {isSubmitting ? "Submitting..." : "Submit feedback"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="mb-6">
            <h2 className="text-base font-semibold text-zinc-900">
              Your submissions
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Follow the status of feedback you've sent.
            </p>
          </div>

          {feedbackQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-xl bg-zinc-100"
                />
              ))}
            </div>
          ) : feedbackQuery.isError ? (
            <div className="rounded-xl bg-red-50 p-5 text-center">
              <p className="text-sm text-red-700">
                Unable to load your feedback submissions.
              </p>
              <button
                type="button"
                onClick={() => void feedbackQuery.refetch()}
                className="mt-3 text-sm font-semibold text-red-700 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : feedback.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 px-5 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
                <MessageSquare size={22} />
              </div>
              <p className="mt-4 text-sm font-semibold text-zinc-800">
                Nothing here yet
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Your feedback submissions will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {feedback.map((item) => (
                <article
                  key={item._id}
                  className="rounded-xl border border-zinc-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      {item.type.replace("-", " ")}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>

                  <h3 className="mt-3 text-sm font-semibold text-zinc-900">
                    {item.subject}
                  </h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-zinc-600">
                    {item.message}
                  </p>
                  <p className="mt-3 text-xs text-zinc-400">
                    Submitted{" "}
                    {format(
                      new Date(item.createdAt),
                      "dd MMM yyyy, hh:mm a"
                    )}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
